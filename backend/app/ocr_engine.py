import base64
import io
import re
import threading
import time
import uuid
from typing import Dict, List, Tuple

import easyocr
import fitz  # PyMuPDF
import numpy as np
from PIL import Image, ImageOps

from .models import ExtractedStructure, OcrExtractionResponse, SUPPORTED_LANGUAGES

_READER_LOCK = threading.Lock()
_OCR_READER = None

ALLOWED_EXTENSIONS = {"pdf", "jpg", "jpeg", "png"}


def get_easyocr_reader() -> easyocr.Reader:
    """Lazily initialize and cache the EasyOCR reader."""
    global _OCR_READER
    if _OCR_READER is None:
        with _READER_LOCK:
            if _OCR_READER is None:
                # English model handles Latin-script Indian government forms cleanly
                # without downloading hundreds of megabytes of extra weights on first run.
                _OCR_READER = easyocr.Reader(["en"], gpu=False, verbose=False)
    return _OCR_READER


def validate_upload(filename: str, content: bytes, max_bytes: int) -> str:
    """Validate file extension, size limit, and magic bytes."""
    if not filename or "." not in filename:
        raise ValueError("Invalid filename. Please upload a PDF, JPG, or PNG file.")

    ext = filename.rsplit(".", 1)[-1].lower().strip()
    if ext not in ALLOWED_EXTENSIONS:
        raise ValueError(
            f"Unsupported file format '.{ext}'. Only PDF, JPG, JPEG, and PNG are allowed."
        )

    if len(content) == 0:
        raise ValueError("The uploaded file is empty.")

    if len(content) > max_bytes:
        limit_mb = max_bytes // (1024 * 1024)
        raise ValueError(f"File exceeds the maximum allowed size of {limit_mb} MB.")

    # Verify magic bytes (PDF spec allows %PDF- within first 1024 bytes)
    if ext == "pdf" and b"%PDF-" not in content[:1024]:
        raise ValueError("File extension is .pdf, but file header is not a valid PDF document.")
    if ext in {"jpg", "jpeg"} and not content[:3].startswith(b"\xff\xd8\xff"):
        raise ValueError("File extension is .jpg/.jpeg, but content is not a valid JPEG image.")
    if ext == "png" and not content[:8].startswith(b"\x89PNG\r\n\x1a\n"):
        raise ValueError("File extension is .png, but content is not a valid PNG image.")

    return ext


def _pil_to_data_url(img: Image.Image, max_width: int = 1000) -> str:
    preview = img.copy()
    if preview.width > max_width:
        ratio = max_width / float(preview.width)
        preview = preview.resize(
            (max_width, max(1, int(preview.height * ratio))), Image.Resampling.LANCZOS
        )
    buf = io.BytesIO()
    preview.save(buf, format="PNG", optimize=True)
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/png;base64,{b64}"


def _to_white_rgb(img: Image.Image) -> Image.Image:
    """Convert image to RGB, compositing any alpha transparency onto white background."""
    img = ImageOps.exif_transpose(img)
    if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
        rgba = img.convert("RGBA")
        bg = Image.new("RGB", rgba.size, (255, 255, 255))
        bg.paste(rgba, mask=rgba.split()[3])
        return bg
    return img.convert("RGB")


def _run_easyocr_on_image(img: Image.Image) -> Tuple[str, float]:
    """Run EasyOCR on a PIL Image and return reconstructed text and average confidence."""
    rgb = _to_white_rgb(img)
    # Upscale very small images so small form labels are readable by OCR
    if rgb.width < 900:
        scale = min(2.0, 1100.0 / max(1, rgb.width))
        rgb = rgb.resize(
            (int(rgb.width * scale), int(rgb.height * scale)), Image.Resampling.LANCZOS
        )
    elif rgb.width > 2400:
        scale = 2400.0 / rgb.width
        rgb = rgb.resize(
            (2400, int(rgb.height * scale)), Image.Resampling.LANCZOS
        )

    arr = np.array(rgb)
    reader = get_easyocr_reader()
    results = reader.readtext(arr, detail=1, paragraph=False)

    if not results:
        return "", 0.0

    # Group OCR boxes into visual lines by vertical midpoint proximity
    items = []
    confidences = []
    for bbox, text, conf in results:
        cleaned = str(text).strip()
        if not cleaned:
            continue
        ys = [pt[1] for pt in bbox]
        xs = [pt[0] for pt in bbox]
        y_mid = sum(ys) / len(ys)
        y_height = max(ys) - min(ys)
        x_left = min(xs)
        items.append((y_mid, y_height, x_left, cleaned))
        confidences.append(float(conf))

    if not items:
        return "", 0.0

    items.sort(key=lambda t: (t[0], t[2]))
    lines: List[List[Tuple[float, str]]] = []
    current_y = items[0][0]
    current_tol = max(14.0, items[0][1] * 0.65)
    current_line: List[Tuple[float, str]] = []

    for y_mid, y_h, x_left, txt in items:
        if abs(y_mid - current_y) <= current_tol:
            current_line.append((x_left, txt))
        else:
            current_line.sort(key=lambda p: p[0])
            lines.append(current_line)
            current_line = [(x_left, txt)]
            current_y = y_mid
            current_tol = max(14.0, y_h * 0.65)

    if current_line:
        current_line.sort(key=lambda p: p[0])
        lines.append(current_line)

    reconstructed_lines = ["  ".join(part for _, part in line) for line in lines]
    avg_conf = sum(confidences) / len(confidences) if confidences else 0.0
    return "\n".join(reconstructed_lines), round(avg_conf, 3)


def detect_script_language(text: str) -> Tuple[str, str]:
    """Detect primary script/language in extracted text via Unicode ranges."""
    if not text.strip():
        return "en", "English"

    counts: Dict[str, int] = {
        "kn": len(re.findall(r"[\u0C80-\u0CFF]", text)),
        "hi": len(re.findall(r"[\u0900-\u097F]", text)),
        "ta": len(re.findall(r"[\u0B80-\u0BFF]", text)),
        "te": len(re.findall(r"[\u0C00-\u0C7F]", text)),
        "ml": len(re.findall(r"[\u0D00-\u0D7F]", text)),
        "bn": len(re.findall(r"[\u0980-\u09FF]", text)),
        "gu": len(re.findall(r"[\u0A80-\u0AFF]", text)),
        "en": len(re.findall(r"[A-Za-z]", text)),
    }
    best_code = max(counts, key=lambda k: counts[k])
    if counts[best_code] == 0:
        best_code = "en"
    return best_code, SUPPORTED_LANGUAGES[best_code]["name"]


def extract_form_structure(text: str) -> ExtractedStructure:
    """Extract headings, labels, fields, instructions, and checkboxes from OCR text."""
    headings: List[str] = []
    labels: List[str] = []
    fields: List[str] = []
    instructions: List[str] = []
    checkboxes: List[str] = []

    raw_lines = [line.strip() for line in text.splitlines() if line.strip()]
    for line in raw_lines:
        clean = re.sub(r"\s{2,}", " ", line)
        lower = clean.lower()

        # Checkboxes
        if any(tok in clean for tok in ["[ ]", "[x]", "☐", "☑", "□"]) or re.search(
            r"\b(yes\s*/\s*no|male\s*/\s*female)\b", lower
        ):
            checkboxes.append(clean)

        # Instructions / notes
        if (
            lower.startswith(("note:", "instruction", "important:", "please ", "attach ", "enclose "))
            or re.match(r"^\d+[\.\)]\s+.{15,}", clean)
            and any(
                kw in lower
                for kw in ["must", "attach", "submit", "eligible", "income", "document", "self-attested", "upload", "verify", "last date", "deadline"]
            )
        ):
            instructions.append(clean)
            continue

        # Headings
        if (
            (clean.isupper() and 4 <= len(clean) <= 90 and not re.search(r"_{3,}", clean))
            or re.match(r"^(section|part|step)\s+[a-z0-9]+", lower)
            or ("application form" in lower and len(clean) < 95)
        ):
            headings.append(clean)
            continue

        # Fields and labels
        if (
            ":" in clean
            or "_" in clean
            or "*" in clean
            or "(mandatory)" in lower
            or "(optional)" in lower
            or re.match(r"^\d+[\.\)]\s+[A-Za-z]", clean)
        ):
            field_name = clean.split(":")[0].strip(" _-:") if ":" in clean else clean
            labels.append(clean)
            if 2 <= len(field_name) <= 100:
                fields.append(field_name)

    def _dedupe(seq: List[str], limit: int = 35) -> List[str]:
        seen = set()
        out = []
        for item in seq:
            key = item.lower()
            if key not in seen:
                seen.add(key)
                out.append(item)
            if len(out) >= limit:
                break
        return out

    return ExtractedStructure(
        headings=_dedupe(headings, 15),
        labels=_dedupe(labels, 40),
        fields=_dedupe(fields, 35),
        instructions=_dedupe(instructions, 25),
        checkboxes=_dedupe(checkboxes, 20),
    )


def process_document(filename: str, content: bytes, max_bytes: int) -> OcrExtractionResponse:
    """Validate and extract text, structure, and previews from PDF or image bytes."""
    start = time.perf_counter()
    ext = validate_upload(filename, content, max_bytes)
    doc_id = f"doc_{uuid.uuid4().hex[:12]}"

    preview_images: List[str] = []
    page_texts: List[str] = []
    ocr_confidences: List[float] = []
    engine_modes: List[str] = []
    page_count = 1

    if ext == "pdf":
        try:
            pdf = fitz.open(stream=content, filetype="pdf")
        except Exception as exc:
            raise ValueError(f"Could not read PDF file: {exc}") from exc

        if pdf.is_encrypted:
            raise ValueError("This PDF is password-protected. Please upload an unlocked PDF.")

        page_count = len(pdf)
        if page_count == 0:
            raise ValueError("The uploaded PDF has 0 pages.")

        pages_to_scan = min(page_count, 8)
        for idx in range(pages_to_scan):
            page = pdf[idx]
            embedded = page.get_text("text").strip()

            # Render preview for first 4 pages
            if idx < 4 or len(re.sub(r"\s+", "", embedded)) < 40:
                pix = page.get_pixmap(matrix=fitz.Matrix(2.0, 2.0), alpha=False)
                pil_page = Image.open(io.BytesIO(pix.tobytes("png")))
                if idx < 4:
                    preview_images.append(_pil_to_data_url(pil_page))
            else:
                pil_page = None

            meaningful_embedded = len(re.sub(r"[^A-Za-z0-9\u0900-\u0D7F]", "", embedded))
            if meaningful_embedded >= 40:
                page_texts.append(f"--- Page {idx + 1} ---\n{embedded}")
                ocr_confidences.append(0.98)
                engine_modes.append("PyMuPDF Text Layer")
            else:
                if pil_page is None:
                    pix = page.get_pixmap(matrix=fitz.Matrix(2.0, 2.0), alpha=False)
                    pil_page = Image.open(io.BytesIO(pix.tobytes("png")))
                ocr_txt, conf = _run_easyocr_on_image(pil_page)
                if ocr_txt:
                    page_texts.append(f"--- Page {idx + 1} (OCR) ---\n{ocr_txt}")
                ocr_confidences.append(conf)
                engine_modes.append("PyMuPDF + EasyOCR")

        pdf.close()
        file_type = "PDF Document"
    else:
        try:
            img = Image.open(io.BytesIO(content))
            img.verify()
            img = Image.open(io.BytesIO(content))
        except Exception as exc:
            raise ValueError(f"Could not decode image file: {exc}") from exc

        img = _to_white_rgb(img)
        preview_images.append(_pil_to_data_url(img))
        ocr_txt, conf = _run_easyocr_on_image(img)
        if ocr_txt:
            page_texts.append(ocr_txt)
        ocr_confidences.append(conf)
        engine_modes.append("EasyOCR + Pillow")
        file_type = "JPEG Image" if ext in {"jpg", "jpeg"} else "PNG Image"

    full_text = "\n\n".join(page_texts).strip()
    avg_conf = round(sum(ocr_confidences) / len(ocr_confidences), 3) if ocr_confidences else 0.0
    meaningful_chars = len(re.sub(r"[^A-Za-z0-9\u0900-\u0D7F]", "", full_text))

    unreadable = False
    clarity_warning = None
    if meaningful_chars < 20 or (avg_conf < 0.28 and meaningful_chars < 65):
        unreadable = True
        clarity_warning = (
            "The uploaded document text appears very blurry, blank, or low-contrast "
            f"(detected {meaningful_chars} readable characters, average OCR confidence {int(avg_conf * 100)}%). "
            "Please upload a sharper, well-lit scan or high-resolution PDF/image so FormSense can explain fields accurately."
        )

    lang_code, lang_name = detect_script_language(full_text)
    structure = extract_form_structure(full_text)
    elapsed_ms = int((time.perf_counter() - start) * 1000)
    unique_engines = " + ".join(dict.fromkeys(engine_modes)) if engine_modes else "EasyOCR"

    return OcrExtractionResponse(
        document_id=doc_id,
        filename=filename,
        file_type=file_type,
        page_count=page_count,
        ocr_engine_used=unique_engines,
        detected_language=lang_code,
        detected_language_name=lang_name,
        average_confidence=avg_conf,
        unreadable_or_unclear=unreadable,
        clarity_warning=clarity_warning,
        extracted_text=full_text,
        structure=structure,
        preview_images=preview_images,
        processing_ms=elapsed_ms,
        is_demo=False,
    )
