# FormSense — AI-Powered Government Form Assistant

**Tagline:** *"Understand Forms. Apply with Confidence."*

FormSense helps students, parents, and citizens understand complex government application forms, scholarship applications, welfare schemes, and official documents. Users can upload a PDF, JPG, PNG, or scanned form to run real OCR text extraction, view field-by-field explanations in plain English and 9 Indian regional languages, detect missing supporting documents, check eligibility against stated criteria, ask a context-aware AI assistant, track progress, and download a formatted PDF report.

---

## Key Features

- **Landing Page & SaaS Dashboard**: Responsive blue/white/purple glassmorphic UI with animated document scanning hero, how-it-works, 9-language showcase, student/parent/citizen benefits, clearly labelled illustrative demo stats & sample testimonials, FAQ, and dark/high-contrast/font-scaling accessibility modes.
- **Real OCR & PDF Extraction (`PyMuPDF` + `EasyOCR` + `Pillow`)**:
  - Validates file extensions, magic bytes, and size limits (15 MB default).
  - Extracts embedded text from PDFs or renders scanned PDF pages at 2× scale and runs EasyOCR.
  - Detects unreadable/blurry uploads via character yield & confidence checks and requests a clearer upload rather than fabricating text.
  - Displays multi-page previews and an editable OCR verification box.
- **Field-by-Field Explanations & 9 Regional Languages**:
  - Supports **English, Kannada (ಕನ್ನಡ), Hindi (हिन्दी), Tamil (தமிழ்), Telugu (తెలుగు), Malayalam (മലയാളം), Marathi (मराठी), Bengali (বাংলা), and Gujarati (ગુજરાતી)**.
  - Shows Original Field, Simple English, Kannada, Selected Language, Example, Mandatory/Optional status, Instructions, and Common Mistakes to Avoid.
  - Includes Bookmarks, Copy, Text-to-Speech (`speechSynthesis`), and Download Translated Explanations.
- **Missing Document Detection**: Extracts document requirements strictly from the uploaded form instructions (`Required`, `Optional`, `Unclear/Conditional`) and lets users mark items as `Available`, `Uploaded`, `Pending`, or `Missing`.
- **Honest Eligibility Guidance**: Compares applicant entries against extracted/sample criteria using four clear statuses (`Eligible based on provided information`, `Potentially eligible`, `Not enough information`, `Appears not to meet a stated requirement`) with official source links and zero false guarantees.
- **FormSense Assistant Chatbot**: Context-aware Q&A grounded in the currently loaded document.
- **6-Step Progress Tracker & PDF Report Generation**: Interactive tracker (explicitly noting FormSense never auto-submits applications) + downloadable PDF summary via FastAPI + browser Print-to-PDF.
- **Demo Mode**: Built-in Sample State Post-Matric Scholarship Form + downloadable sample PNG to test real EasyOCR end-to-end.

---

## Project Structure

```text
IDET/
├── .env.example
├── README.md
├── supabase/
│   └── schema.sql
├── backend/
│   ├── requirements.txt
│   └── app/
│       ├── __init__.py
│       ├── config.py
│       ├── models.py
│       ├── ocr_engine.py
│       ├── demo_data.py
│       ├── ai_service.py
│       ├── pdf_report.py
│       └── main.py
└── frontend/
    ├── package.json
    ├── vite.config.ts
    ├── index.html
    └── src/
        ├── index.css
        ├── App.tsx
        ├── types/formsense.ts
        ├── lib/api.ts
        ├── lib/supabase.ts
        └── components/
```

---

## Local Installation & Running

### 1. Environment Configuration
Copy `.env.example` to `.env` in the project root (and optionally `frontend/.env` for Vite variables):

```bash
cp .env.example .env
```

- **Live LLM Mode (Optional):** Set `GEMINI_API_KEY` or `OPENAI_API_KEY` in `.env` for live generative field explanations, regional translations, and conversational Q&A.
- **Transparent Local / Demo Mode:** If no API key is set, FormSense automatically runs real EasyOCR/PyMuPDF extraction paired with deterministic form parsing + curated multilingual Demo Mode (clearly labelled in the UI).
- **Supabase (Optional):** Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `frontend/.env`, run `supabase/schema.sql`, and deploy the 6 Edge Functions (`analyze-document`, `explain-field`, `translate-content`, `document-checker`, `eligibility-checker`, `formsense-chat`):

```bash
supabase login
supabase link --project-ref <YOUR_PROJECT_REF>
supabase secrets set GEMINI_API_KEY=<YOUR_GEMINI_API_KEY> GEMINI_MODEL=gemini-2.5-flash
supabase functions deploy analyze-document
supabase functions deploy explain-field
supabase functions deploy translate-content
supabase functions deploy document-checker
supabase functions deploy eligibility-checker
supabase functions deploy formsense-chat
```

### 2. Start Backend (FastAPI + EasyOCR + PyMuPDF)
```bash
python3 -m venv backend/.venv
source backend/.venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.app.main:app --reload --port 8000
```
API docs will be available at `http://localhost:8000/docs`.

### 3. Start Frontend (React + TypeScript + Vite + Tailwind CSS)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

---

## Security & Privacy Design

- Uploaded files are validated by extension, magic bytes, and size (`MAX_UPLOAD_SIZE_MB=15`).
- Documents are processed transiently in memory; raw document text is never logged to console/files or used for model training.
- Secret API keys stay strictly in backend `.env` and are never exposed to frontend bundles.
- One-click document & history deletion is available in both Document History and Privacy & Accessibility settings.
