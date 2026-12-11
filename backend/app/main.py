import base64
import logging
from fastapi import FastAPI, File, HTTPException, Request, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .ai_service import (
    GeminiServiceError,
    analyze_document,
    answer_chat_question,
    evaluate_eligibility,
    explain_single_field,
    translate_analysis,
)
from .config import get_settings
from .demo_data import (
    SAMPLE_FORM_TEXT,
    build_sample_scholarship_image_bytes,
)
from .models import (
    AnalyzeDocumentRequest,
    AnalyzeDocumentResponse,
    ChatRequest,
    ChatResponse,
    EligibilityCheckRequest,
    EligibilityCheckResponse,
    ExplainFieldRequest,
    ExplainFieldResponse,
    ExtractedStructure,
    OcrExtractionResponse,
    PdfReportRequest,
    SUPPORTED_LANGUAGES,
    TranslateRequest,
    TranslateResponse,
)
from .ocr_engine import extract_form_structure, process_document
from .pdf_report import generate_pdf_report

# Avoid logging personal document content
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("formsense")

settings = get_settings()

app = FastAPI(
    title="FormSense API",
    description="AI-Powered Government Form Assistant — OCR, Field Explanations, Regional Translation & Eligibility Guidance",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list + ["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(GeminiServiceError)
async def gemini_error_handler(_request: Request, exc: GeminiServiceError):
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.message, "code": exc.error_code},
    )


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "service": "FormSense API",
        "ocr_engine": settings.ocr_engine,
        "llm_provider": settings.llm_provider,
        "demo_fallback_active": settings.llm_provider == "demo_local",
        "supabase_configured": bool(settings.supabase_url and settings.supabase_anon_key),
        "max_upload_size_mb": settings.max_upload_size_mb,
        "supported_languages": SUPPORTED_LANGUAGES,
    }


@app.post("/api/documents/extract", response_model=OcrExtractionResponse)
async def extract_document_endpoint(file: UploadFile = File(...)):
    """Upload a PDF, JPG, or PNG form, validate it, and run real PyMuPDF + EasyOCR extraction."""
    try:
        content = await file.read()
        result = process_document(
            filename=file.filename or "uploaded_form",
            content=content,
            max_bytes=settings.max_upload_bytes,
        )
        logger.info(
            "Processed upload ext=%s pages=%s engine=%s unclear=%s",
            result.file_type,
            result.page_count,
            result.ocr_engine_used,
            result.unreadable_or_unclear,
        )
        return result
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve)) from ve
    except Exception as exc:
        logger.exception("Unexpected OCR error")
        raise HTTPException(status_code=500, detail=f"Document extraction failed: {exc}") from exc


@app.post("/api/documents/analyze", response_model=AnalyzeDocumentResponse)
async def analyze_document_endpoint(req: AnalyzeDocumentRequest):
    """Analyze extracted form text (and optional multimodal image) into field explanations and checklist."""
    if not req.extracted_text.strip() and not req.image_base64:
        raise HTTPException(status_code=400, detail="Extracted text is empty. Upload a clearer document first.")
    return await analyze_document(req, settings)


@app.post("/api/documents/explain-field", response_model=ExplainFieldResponse)
async def explain_field_endpoint(req: ExplainFieldRequest):
    """Explain an individual form field in English, Kannada, and selected language."""
    if not req.field_name.strip():
        raise HTTPException(status_code=400, detail="field_name is required.")
    return await explain_single_field(req, settings)


@app.post("/api/translate", response_model=TranslateResponse)
async def translate_endpoint(req: TranslateRequest):
    """Translate explanations, instructions, and checklist names into selected regional language."""
    return await translate_analysis(req, settings)


@app.post("/api/eligibility/check", response_model=EligibilityCheckResponse)
def eligibility_check_endpoint(req: EligibilityCheckRequest):
    """Compare applicant inputs with stated or sample eligibility criteria."""
    return evaluate_eligibility(req)


@app.post("/api/chat", response_model=ChatResponse)
async def chat_endpoint(req: ChatRequest):
    """Context-aware FormSense Assistant Q&A grounded in the uploaded document."""
    if not req.question.strip():
        raise HTTPException(status_code=400, detail="Please enter a question.")
    return await answer_chat_question(req, settings)


@app.post("/api/reports/pdf")
def report_pdf_endpoint(req: PdfReportRequest):
    """Generate and stream a downloadable PDF summary report."""
    pdf_bytes = generate_pdf_report(req)
    safe_name = "".join(c if c.isalnum() or c in "-_" else "_" for c in req.document_name)[:50] or "formsense_report"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="FormSense_{safe_name}.pdf"'},
    )


@app.get("/api/demo/sample-ocr", response_model=OcrExtractionResponse)
def get_demo_sample_ocr():
    """Return the sample scholarship application form with preview image for Demo Mode."""
    png_bytes = build_sample_scholarship_image_bytes()
    b64 = base64.b64encode(png_bytes).decode("ascii")
    structure: ExtractedStructure = extract_form_structure(SAMPLE_FORM_TEXT)
    return OcrExtractionResponse(
        document_id="demo_sample_scholarship_2026",
        filename="Sample_State_PostMatric_Scholarship_Form.png",
        file_type="Sample Demo Form (PNG)",
        page_count=1,
        ocr_engine_used="Demo Sample Dataset (Downloadable PNG for Real OCR Testing)",
        detected_language="en",
        detected_language_name="English",
        average_confidence=0.99,
        unreadable_or_unclear=False,
        clarity_warning=None,
        extracted_text=SAMPLE_FORM_TEXT,
        structure=structure,
        preview_images=[f"data:image/png;base64,{b64}"],
        processing_ms=12,
        is_demo=True,
    )


@app.get("/api/demo/sample-image")
def download_sample_form_image():
    """Download the sample scholarship form PNG so users can test real EasyOCR upload on it."""
    png_bytes = build_sample_scholarship_image_bytes()
    return Response(
        content=png_bytes,
        media_type="image/png",
        headers={"Content-Disposition": 'attachment; filename="Sample_Scholarship_Form.png"'},
    )
