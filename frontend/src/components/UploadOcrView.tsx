import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileImage,
  RefreshCw,
  UploadCloud,
} from 'lucide-react';
import { getDemoSampleImageUrl, uploadWithProgress } from '../lib/api';
import type { OcrExtractionResponse } from '../types/formsense';
import { Badge, Button, Card, ProgressBar } from './ui';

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
      return 'Unsupported file type. Upload a PDF, JPG, JPEG, or PNG document.';
    }
    if (file.size === 0) {
      return 'The selected file is empty.';
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      return `File exceeds the ${MAX_MB} MB limit. Please upload a smaller scan or PDF.`;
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

  // Clear stage indicator: Uploading -> OCR extraction -> Analysis -> Done
  const activeStage = uploading
    ? progress < 90
      ? 0
      : 1
    : analyzing
    ? 2
    : currentOcr
    ? 1
    : -1;

  const stages = ['Uploading', 'OCR extraction', 'Analysis', 'Done'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-[var(--fs-text)]">
            Upload Documents
          </h1>
          <p className="mt-0.5 text-[14px] text-[var(--fs-text-muted)]">
            Upload a PDF, JPG, or PNG form to extract text and review fields before analysis.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={getDemoSampleImageUrl()}
            download="Sample_Scholarship_Form.png"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] px-3 text-[13px] font-medium text-[var(--fs-text)] hover:bg-[var(--fs-surface-subtle)] fs-transition"
          >
            <Download className="h-3.5 w-3.5 text-[var(--fs-text-muted)]" strokeWidth={1.5} />
            Sample PNG
          </a>
          <Button variant="secondary" size="sm" onClick={() => void onLoadDemo()}>
            Try sample application
          </Button>
        </div>
      </div>

      {/* Stage Indicator */}
      <Card padding="sm">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {stages.map((label, idx) => {
            const done = activeStage > idx;
            const current = activeStage === idx;
            return (
              <div
                key={label}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-[12px] font-medium ${
                  current
                    ? 'border-[var(--fs-primary)] bg-[var(--fs-primary-tint)] text-[var(--fs-primary-tint-text)]'
                    : done
                    ? 'border-[var(--fs-success-border)] bg-[var(--fs-success-bg)] text-[var(--fs-success-text)]'
                    : 'border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] text-[var(--fs-text-muted)]'
                }`}
              >
                <span className="tabular-nums font-semibold">{idx + 1}.</span>
                <span>{label}</span>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Drag & Drop Zone */}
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
        className={`rounded-xl border-2 border-dashed p-8 text-center fs-transition ${
          dragging
            ? 'border-[var(--fs-primary)] bg-[var(--fs-primary-tint)]'
            : 'border-[var(--fs-border-strong)] bg-[var(--fs-surface)]'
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
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] text-[var(--fs-text-muted)]">
          <UploadCloud className="h-5 w-5" strokeWidth={1.5} />
        </div>
        <h2 className="mt-3 text-[15px] font-semibold text-[var(--fs-text)]">
          {uploading ? 'Processing document...' : 'Drop a government or scholarship form here'}
        </h2>
        <p className="mt-1 text-[13px] text-[var(--fs-text-muted)]">
          Accepts PDF, JPG, JPEG, and PNG up to {MAX_MB} MB.
        </p>

        {!uploading ? (
          <div className="mt-4">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => inputRef.current?.click()}
            >
              Browse files
            </Button>
          </div>
        ) : (
          <div className="mx-auto mt-5 max-w-sm">
            <ProgressBar
              value={progress}
              label={progress < 90 ? 'Uploading file' : 'Running OCR extraction'}
              showPercent
            />
          </div>
        )}
      </div>

      {/* Inline Error Message with Retry */}
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[var(--fs-danger-border)] bg-[var(--fs-danger-bg)] p-4 text-[var(--fs-danger-text)]"
        >
          <div className="flex items-start gap-2.5 text-[13px]">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.5} />
            <div>
              <p className="font-semibold">Document upload failed</p>
              <p className="mt-0.5">{error}</p>
            </div>
          </div>
          {lastFile && (
            <Button
              variant="danger"
              size="sm"
              icon={<RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />}
              onClick={() => void handleFile(lastFile)}
            >
              Retry
            </Button>
          )}
        </div>
      )}

      {/* Extraction Verification & Preview */}
      {currentOcr && (
        <div className="space-y-4">
          {currentOcr.unreadable_or_unclear && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[var(--fs-warn-border)] bg-[var(--fs-warn-bg)] p-4 text-[13px] text-[var(--fs-warn-text)]"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.5} />
              <div>
                <p className="font-semibold">Unclear or low-contrast scan detected</p>
                <p className="mt-0.5 leading-relaxed">{currentOcr.clarity_warning}</p>
              </div>
            </div>
          )}

          {/* Extraction Metadata Row */}
          <Card padding="sm">
            <div className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-[var(--fs-text)]">{currentOcr.filename}</span>
                <Badge variant="neutral">{currentOcr.file_type}</Badge>
                <Badge variant="info">{currentOcr.detected_language_name}</Badge>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-[12px] text-[var(--fs-text-muted)] tabular-nums">
                <span>
                  Confidence: <strong className="text-[var(--fs-text)]">{Math.round(currentOcr.average_confidence * 100)}%</strong>
                </span>
                <span>
                  Pages: <strong className="text-[var(--fs-text)]">{currentOcr.page_count}</strong>
                </span>
                <span>
                  Detected fields: <strong className="text-[var(--fs-text)]">{currentOcr.structure.fields.length}</strong>
                </span>
              </div>
            </div>
          </Card>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Document Preview Panel */}
            <Card padding="sm" className="lg:col-span-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[14px] font-semibold text-[var(--fs-text)]">Document preview</h2>
                {currentOcr.preview_images.length > 1 && (
                  <div className="flex items-center gap-1">
                    {currentOcr.preview_images.map((_, idx) => (
                      <Button
                        key={idx}
                        size="sm"
                        variant={activePageIdx === idx ? 'primary' : 'secondary'}
                        onClick={() => setActivePageIdx(idx)}
                      >
                        P{idx + 1}
                      </Button>
                    ))}
                  </div>
                )}
              </div>

              {currentOcr.preview_images[activePageIdx] ? (
                <div className="overflow-auto rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] max-h-[520px]">
                  <img
                    src={currentOcr.preview_images[activePageIdx]}
                    alt={`Preview of ${currentOcr.filename} page ${activePageIdx + 1}`}
                    className="w-full h-auto object-contain"
                  />
                </div>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-[var(--fs-border)] p-8 text-center">
                  <FileImage className="h-8 w-8 text-[var(--fs-text-muted)]" strokeWidth={1.5} />
                  <p className="mt-2 text-[12px] text-[var(--fs-text-muted)]">
                    No page preview available.
                  </p>
                </div>
              )}
            </Card>

            {/* Extracted Text Verification */}
            <Card padding="sm" className="lg:col-span-7 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[14px] font-semibold text-[var(--fs-text)]">
                    Extracted text verification
                  </h2>
                  <span className="text-[12px] text-[var(--fs-text-muted)]">
                    Review or fix OCR text before running field analysis
                  </span>
                </div>
                <textarea
                  value={verifiedText}
                  onChange={(e) => setVerifiedText(e.target.value)}
                  rows={14}
                  aria-label="Extracted OCR text for verification"
                  className="w-full rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] p-3 font-mono text-[12px] leading-relaxed text-[var(--fs-text)]"
                />

                <div className="grid gap-3 sm:grid-cols-2 text-[12px]">
                  <div className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] p-3">
                    <p className="font-medium text-[var(--fs-text)]">
                      Headings ({currentOcr.structure.headings.length})
                    </p>
                    <p className="mt-1 text-[var(--fs-text-muted)] line-clamp-2">
                      {currentOcr.structure.headings.join(' · ') || 'None detected'}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] p-3">
                    <p className="font-medium text-[var(--fs-text)]">
                      Checkboxes ({currentOcr.structure.checkboxes.length})
                    </p>
                    <p className="mt-1 text-[var(--fs-text-muted)] line-clamp-2">
                      {currentOcr.structure.checkboxes.join(' · ') || 'None detected'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--fs-border)] pt-3">
                <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--fs-success-text)]">
                  <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
                  Ready for field analysis
                </span>
                <Button
                  variant="primary"
                  loading={analyzing}
                  disabled={!verifiedText.trim()}
                  icon={!analyzing ? <ArrowRight className="h-4 w-4" strokeWidth={1.5} /> : undefined}
                  onClick={() => void onRunAnalysis(currentOcr, verifiedText)}
                >
                  {analyzing ? 'Analyzing document...' : 'Analyze form fields'}
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};
