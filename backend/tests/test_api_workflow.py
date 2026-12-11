import io
import fitz
from PIL import Image
from fastapi.testclient import TestClient

from backend.app.main import app


client = TestClient(app)


def test_full_formsense_workflow():
    # 1. Health
    r = client.get("/api/health")
    assert r.status_code == 200, r.text
    health = r.json()
    assert health["status"] == "ok"
    assert health["ocr_engine"] == "easyocr"
    assert len(health["supported_languages"]) == 9

    # 2. Demo sample OCR & PNG
    r_demo = client.get("/api/demo/sample-ocr")
    assert r_demo.status_code == 200
    demo_ocr = r_demo.json()
    assert demo_ocr["is_demo"] is True
    assert len(demo_ocr["preview_images"]) == 1

    r_img = client.get("/api/demo/sample-image")
    assert r_img.status_code == 200
    sample_png_bytes = r_img.content
    assert sample_png_bytes[:8].startswith(b"\x89PNG\r\n\x1a\n")

    # 3. Real EasyOCR extraction on the sample PNG!
    r_ocr = client.post(
        "/api/documents/extract",
        files={"file": ("Sample_Scholarship_Form.png", sample_png_bytes, "image/png")},
    )
    assert r_ocr.status_code == 200, r_ocr.text
    ocr_data = r_ocr.json()
    assert ocr_data["unreadable_or_unclear"] is False
    assert "EasyOCR" in ocr_data["ocr_engine_used"]
    assert "Annual Family Income" in ocr_data["extracted_text"]
    assert len(ocr_data["structure"]["fields"]) >= 5
    print(f"Real EasyOCR extracted {len(ocr_data['extracted_text'])} chars, conf={ocr_data['average_confidence']}")

    # 4. Unreadable blank image handling
    blank_buf = io.BytesIO()
    Image.new("RGB", (400, 400), color=(255, 255, 255)).save(blank_buf, format="PNG")
    r_blank = client.post(
        "/api/documents/extract",
        files={"file": ("blank.png", blank_buf.getvalue(), "image/png")},
    )
    assert r_blank.status_code == 200
    assert r_blank.json()["unreadable_or_unclear"] is True

    # 5. Invalid file validation
    r_bad = client.post(
        "/api/documents/extract",
        files={"file": ("bad.txt", b"hello world", "text/plain")},
    )
    assert r_bad.status_code == 400

    # 6. Real PDF extraction via PyMuPDF
    pdf_doc = fitz.open()
    page = pdf_doc.new_page()
    page.insert_text(
        (72, 72),
        "MUNICIPAL WELFARE FORM\n"
        "1. Applicant Full Name* : _____________________\n"
        "2. Annual Family Income* : ____________________\n"
        "Note: Attach Aadhaar Card and Income Certificate.\n",
    )
    pdf_bytes = pdf_doc.tobytes()
    pdf_doc.close()
    r_pdf = client.post(
        "/api/documents/extract",
        files={"file": ("welfare_form.pdf", pdf_bytes, "application/pdf")},
    )
    assert r_pdf.status_code == 200, r_pdf.text
    pdf_ocr = r_pdf.json()
    assert pdf_ocr["page_count"] == 1
    assert "Applicant Full Name" in pdf_ocr["extracted_text"]
    assert len(pdf_ocr["preview_images"]) == 1

    # 7. Analyze real OCR output (local_rule_based or live LLM)
    r_an = client.post(
        "/api/documents/analyze",
        json={
            "document_id": ocr_data["document_id"],
            "filename": ocr_data["filename"],
            "extracted_text": ocr_data["extracted_text"],
            "target_language": "kn",
            "is_demo": False,
        },
    )
    assert r_an.status_code == 200, r_an.text
    an_data = r_an.json()
    assert len(an_data["fields"]) >= 5
    assert any("Aadhaar" in c["name"] for c in an_data["checklist"])

    # 8. Analyze Demo Mode & Translate across all 9 languages
    r_demo_an = client.post(
        "/api/documents/analyze",
        json={
            "document_id": demo_ocr["document_id"],
            "filename": demo_ocr["filename"],
            "extracted_text": demo_ocr["extracted_text"],
            "target_language": "kn",
            "is_demo": True,
        },
    )
    assert r_demo_an.status_code == 200
    demo_an = r_demo_an.json()
    assert demo_an["analysis_mode"] == "demo"

    for lang in ["en", "kn", "hi", "ta", "te", "ml", "mr", "bn", "gu"]:
        r_tr = client.post(
            "/api/translate",
            json={
                "target_language": lang,
                "fields": demo_an["fields"],
                "instructions": demo_an["important_instructions"],
                "checklist": demo_an["checklist"],
                "summary": demo_an["summary"],
                "is_demo": True,
            },
        )
        assert r_tr.status_code == 200
        assert r_tr.json()["target_language"] == lang

    # 9. Eligibility Check (pass & fail cases)
    r_elig_ok = client.post(
        "/api/eligibility/check",
        json={
            "document_id": demo_ocr["document_id"],
            "form_title": demo_an["form_title"],
            "target_language": "en",
            "is_demo": True,
            "criteria": demo_an["eligibility_criteria"],
            "applicant_profile": {
                "annual_income": "180000",
                "previous_percentage": "78",
                "is_resident_enrolled": "yes",
                "has_aadhaar_bank": "yes",
            },
        },
    )
    assert r_elig_ok.status_code == 200
    assert r_elig_ok.json()["overall_status"] == "eligible_based_on_info"

    r_elig_fail = client.post(
        "/api/eligibility/check",
        json={
            "document_id": demo_ocr["document_id"],
            "form_title": demo_an["form_title"],
            "target_language": "en",
            "is_demo": True,
            "criteria": demo_an["eligibility_criteria"],
            "applicant_profile": {
                "annual_income": "450000",
                "previous_percentage": "78",
                "is_resident_enrolled": "yes",
                "has_aadhaar_bank": "yes",
            },
        },
    )
    assert r_elig_fail.status_code == 200
    assert r_elig_fail.json()["overall_status"] == "appears_not_met"

    # 10. Context-aware Chatbot
    r_chat = client.post(
        "/api/chat",
        json={
            "document_id": demo_ocr["document_id"],
            "filename": demo_ocr["filename"],
            "extracted_text": demo_ocr["extracted_text"],
            "target_language": "kn",
            "question": "Which documents do I need?",
            "fields": demo_an["fields"],
            "checklist": demo_an["checklist"],
            "history": [],
            "is_demo": True,
        },
    )
    assert r_chat.status_code == 200
    assert "Aadhaar" in r_chat.json()["answer"]

    # 11. PDF Report Generation
    r_rep = client.post(
        "/api/reports/pdf",
        json={
            "document_name": demo_ocr["filename"],
            "form_title": demo_an["form_title"],
            "selected_language": "en",
            "summary": demo_an["summary"],
            "fields": demo_an["fields"],
            "checklist": demo_an["checklist"],
            "important_instructions": demo_an["important_instructions"],
            "eligibility_summary": r_elig_ok.json()["summary"],
            "eligibility_evaluations": r_elig_ok.json()["evaluations"],
            "completed_steps": [1, 2, 3, 4, 5],
        },
    )
    assert r_rep.status_code == 200
    assert r_rep.content[:5].startswith(b"%PDF-")
    print("All 11 end-to-end workflow assertions passed! Report PDF bytes:", len(r_rep.content))

    # 12. Explain single field endpoint
    r_exp = client.post(
        "/api/documents/explain-field",
        json={
            "field_name": "Annual Family Income",
            "document_context": "Enter total yearly family income from Income Certificate.",
            "target_language": "kn",
            "is_demo": True,
        },
    )
    assert r_exp.status_code == 200, r_exp.text
    exp_data = r_exp.json()
    assert exp_data["simple_explanation"]
    assert exp_data["kannada_explanation"]

    # 13. Verify invalid Gemini key raises structured 401 (never fabricates AI results)
    import asyncio
    from backend.app.ai_service import GeminiServiceError, analyze_document
    from backend.app.config import Settings
    from backend.app.models import AnalyzeDocumentRequest

    fake_settings = Settings(gemini_api_key="AIzaInvalidKeyForTesting12345", gemini_model="gemini-2.5-flash")
    try:
        asyncio.run(
            analyze_document(
                AnalyzeDocumentRequest(
                    document_id="test_err",
                    filename="test.png",
                    extracted_text="1. Applicant Name*: ____",
                    target_language="kn",
                    is_demo=False,
                ),
                fake_settings,
            )
        )
        assert False, "Expected GeminiServiceError when invalid API key is configured"
    except GeminiServiceError as gerr:
        assert gerr.error_code in {"GEMINI_INVALID_KEY", "GEMINI_NETWORK_ERROR", "GEMINI_UPSTREAM_ERROR"}
        print("Verified structured Gemini error handling (no fabricated fallback):", gerr.error_code)


if __name__ == "__main__":
    test_full_formsense_workflow()
