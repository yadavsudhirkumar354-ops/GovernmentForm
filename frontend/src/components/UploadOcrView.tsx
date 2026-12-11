import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  Eye,
  FileImage,
  FileWarning,
  Loader2,
  ScanText,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import { getDemoSampleImageUrl, uploadWithProgress } from '../lib/api';
import type { OcrExtractionResponse } from '../types/formsense';

interface UploadOcrViewProps {
  currentOcr: OcrExtractionResponse | null;
  onOcrComplete: (ocr: OcrExtractionResponse, originalFile?: File) => void;
  onRunAnalysis: (ocr: OcrExtractionResponse, editedText: string) => Promise<void>;
  onLoadDemo: () => Promise<void>;
  analyzing: boolean;
}

const MAX_MB = 15;
const ALLOWED_MIME_OR_EXT = ['application/pdf', 'image/jpeg', 'image/png'];

export const UploadOcrView: React.FC<UploadOcrViewProps> = ({
  currentOcr,
  onOcrComplete,
  onRunAnalysis,
  onLoadDemo,
  analyzing,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [lastFile, setLastFile] = useState<File | null>(null);
  const [activePageIdx, setActivePageIdx] = useState(0);
  const [verifiedText, setVerifiedText] = useState(currentOcr?.extracted_text || '');

  React.useEffect(() => {
    if (currentOcr) {
      setVerifiedText(currentOcr.extracted_text);
      setActivePageIdx(0);
    }
  }, [currentOcr]);

  const validateClientFile = (file: File): string | null => {
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext) && !ALLOWED_MIME_OR_EXT.includes(file.type)) {
      return 'Unsupported file type. Please upload a PDF, JPG, JPEG, or PNG file.';
    }
    if (file.size === 0) {
      return 'The selected file is empty.';
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      return `File exceeds the ${MAX_MB} MB limit. Please upload a smaller scan or compressed PDF.`;
    }
    return null;
  };

  const handleFile = async (file: File) => {
    setError(null);
    setLastFile(file);
    const validationErr = validateClientFile(file);
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setUploading(true);
    setProgress(12);
    try {
      const res = await uploadWithProgress(file, (pct) => setProgress(pct));
      onOcrComplete(res, file);
      setVerifiedText(res.extracted_text);
      setActivePageIdx(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to extract document text.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">AI Document Upload &amp; OCR Verification</h1>
          <p className="text-sm text-[var(--fs-text-muted)]">
            Upload a PDF, JPG, PNG, or scanned form. Real PyMuPDF + EasyOCR extraction runs on the FastAPI backend.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={getDemoSampleImageUrl()}
            download="Sample_Scholarship_Form.png"
            className="inline-flex items-center gap-1.5 rounded-xl fs-card px-3.5 py-2 text-xs font-bold hover:border-blue-400 transition"
          >
            <Download className="h-3.5 w-3.5 text-blue-600" />
            Download Sample PNG (Test Real OCR)
          </a>
          <button
            onClick={onLoadDemo}
            className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-purple-700 transition cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Load Demo Mode
          </button>
        </div>
      </div>

      {/* Drag & Drop Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) void handleFile(f);
        }}
        onClick={() => !uploading && inputRef.current?.click()}
        className={`rounded-3xl border-2 border-dashed p-8 text-center transition cursor-pointer ${
          dragging
            ? 'border-blue-600 bg-blue-50/80 dark:bg-blue-950/30'
            : 'border-indigo-300/70 fs-glass hover:border-blue-500'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f);
            e.target.value = '';
          }}
        />
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 text-white shadow-lg">
          {uploading ? <Loader2 className="h-7 w-7 animate-spin" /> : <UploadCloud className="h-7 w-7" />}
        </div>
        <h2 className="mt-4 text-lg font-extrabold">
          {uploading ? 'Scanning & Extracting Text with OCR…' : 'Drag & Drop Your Government Form Here'}
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-[var(--fs-text-muted)]">
          Supports PDF, JPG, JPEG, and PNG up to {MAX_MB} MB. Processed transiently without model training.
        </p>

        {uploading && (
          <div className="mx-auto mt-5 max-w-md space-y-1.5">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-600 to-purple-600 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs font-bold text-blue-600">
              {progress < 90 ? `Uploading (${progress}%)…` : 'Running PyMuPDF / EasyOCR engine…'}
            </p>
          </div>
        )}
      </div>

      {error && (
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-rose-300 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-800 dark:text-rose-200">
          <div className="flex items-start gap-3">
            <FileWarning className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Upload / OCR Error</p>
              <p className="text-xs mt-0.5">{error}</p>
            </div>
          </div>
          {lastFile && (
            <button
              onClick={() => void handleFile(lastFile)}
              className="rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
            >
              Retry Upload
            </button>
          )}
        </div>
      )}

      {currentOcr && (
        <div className="space-y-5">
          {/* Clarity Warning if Unreadable */}
          {currentOcr.unreadable_or_unclear && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 p-4 text-amber-900 dark:text-amber-200">
              <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-amber-600" />
              <div className="text-sm">
                <p className="font-extrabold">Unclear or Low-Contrast Document Detected</p>
                <p className="mt-1 text-xs leading-relaxed">{currentOcr.clarity_warning}</p>
              </div>
            </div>
          )}

          {/* Metadata Strip */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="fs-card rounded-2xl p-4">
              <p className="text-[11px] font-bold uppercase text-[var(--fs-text-muted)]">OCR Engine</p>
              <p className="mt-1 text-sm font-extrabold">{currentOcr.ocr_engine_used}</p>
            </div>
            <div className="fs-card rounded-2xl p-4">
              <p className="text-[11px] font-bold uppercase text-[var(--fs-text-muted)]">Detected Language</p>
              <p className="mt-1 text-sm font-extrabold">{currentOcr.detected_language_name}</p>
            </div>
            <div className="fs-card rounded-2xl p-4">
              <p className="text-[11px] font-bold uppercase text-[var(--fs-text-muted)]">OCR Confidence</p>
              <p className="mt-1 text-sm font-extrabold">
                {Math.round(currentOcr.average_confidence * 100)}% ({currentOcr.page_count} page
                {currentOcr.page_count === 1 ? '' : 's'})
              </p>
            </div>
            <div className="fs-card rounded-2xl p-4">
              <p className="text-[11px] font-bold uppercase text-[var(--fs-text-muted)]">Extracted Items</p>
              <p className="mt-1 text-sm font-extrabold">
                {currentOcr.structure.fields.length} fields • {currentOcr.structure.headings.length} headings
              </p>
            </div>
          </div>

          {/* Side-by-Side Preview & Extracted Text Verification */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Document / PDF Preview */}
            <div className="lg:col-span-5 fs-card rounded-2xl p-4 flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 text-sm font-extrabold">
                  <Eye className="h-4 w-4 text-blue-600" />
                  Document Preview
                </span>
                {currentOcr.preview_images.length > 1 && (
                  <div className="flex items-center gap-1.5 text-xs">
                    {currentOcr.preview_images.map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => setActivePageIdx(idx)}
                        className={`rounded-lg px-2.5 py-1 font-bold cursor-pointer ${
                          activePageIdx === idx
                            ? 'bg-blue-600 text-white'
                            : 'border border-[var(--fs-border)]'
                        }`}
                      >
                        P{idx + 1}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {currentOcr.preview_images[activePageIdx] ? (
                <div className="overflow-auto rounded-xl border border-[var(--fs-border)] bg-slate-100 dark:bg-slate-900 max-h-[520px]">
                  <img
                    src={currentOcr.preview_images[activePageIdx]}
                    alt={`Preview of ${currentOcr.filename} page ${activePageIdx + 1}`}
                    className="w-full h-auto object-contain"
                  />
                </div>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--fs-border)] p-8 text-center">
                  <FileImage className="h-10 w-10 text-[var(--fs-text-muted)]" />
                  <p className="mt-2 text-xs text-[var(--fs-text-muted)]">Preview unavailable for this page.</p>
                </div>
              )}
            </div>

            {/* Extracted Text Verification + Detected Structure */}
            <div className="lg:col-span-7 fs-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-extrabold">
                    <ScanText className="h-4 w-4 text-purple-600" />
                    Verify Extracted OCR Text
                  </span>
                  <span className="text-[11px] text-[var(--fs-text-muted)]">
                    Edit any OCR typo below before generating explanations
                  </span>
                </div>
                <textarea
                  value={verifiedText}
                  onChange={(e) => setVerifiedText(e.target.value)}
                  rows={12}
                  aria-label="Extracted OCR text for verification"
                  className="w-full rounded-xl border border-[var(--fs-border)] bg-slate-50/70 dark:bg-slate-900/70 p-3 font-mono text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500"
                />

                {/* Extracted Structure Summary */}
                <div className="mt-3 grid gap-2 sm:grid-cols-2 text-xs">
                  <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/30 p-3">
                    <p className="font-bold text-blue-700 dark:text-blue-300">
                      Detected Headings ({currentOcr.structure.headings.length})
                    </p>
                    <p className="mt-1 text-[var(--fs-text-muted)] line-clamp-2">
                      {currentOcr.structure.headings.join(' • ') || 'None detected'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-purple-50/70 dark:bg-purple-950/30 p-3">
                    <p className="font-bold text-purple-700 dark:text-purple-300">
                      Checkboxes &amp; Options ({currentOcr.structure.checkboxes.length})
                    </p>
                    <p className="mt-1 text-[var(--fs-text-muted)] line-clamp-2">
                      {currentOcr.structure.checkboxes.join(' • ') || 'None detected'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--fs-border)] pt-4">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                  <CheckCircle2 className="h-4 w-4" />
                  Step 2 ready: verify text &amp; explain fields
                </span>
                <button
                  onClick={() => void onRunAnalysis(currentOcr, verifiedText)}
                  disabled={analyzing || !verifiedText.trim()}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-2.5 text-sm font-bold text-white shadow-md hover:opacity-95 transition cursor-pointer disabled:opacity-60"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Analyzing Form Fields…
                    </>
                  ) : (
                    <>
                      Explain Every Field &amp; Check Docs
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
