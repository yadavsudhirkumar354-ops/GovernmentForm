import type {
  AnalyzeDocumentResponse,
  ChatMessage,
  ChecklistDocumentItem,
  EligibilityCheckResponse,
  EligibilityCriterion,
  FormFieldExplanation,
  LanguageCode,
  OcrExtractionResponse,
} from '../types/formsense';
import { FormSenseApiError, invokeEdgeFunction, isSupabaseConfigured } from './supabase';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '';

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    let code = 'HTTP_ERROR';
    try {
      const err = await res.json();
      if (err?.detail) msg = String(err.detail);
      else if (err?.error) msg = String(err.error);
      if (err?.code) code = String(err.code);
    } catch {
      // ignore parse failure
    }
    throw new FormSenseApiError(msg, code, res.status, code !== 'GEMINI_INVALID_KEY');
  }
  return res.json() as Promise<T>;
}

export interface HealthResponse {
  status: string;
  service: string;
  ocr_engine: string;
  llm_provider: string;
  demo_fallback_active: boolean;
  supabase_configured: boolean;
  max_upload_size_mb: number;
}

export async function fetchHealth(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE}/api/health`);
  return handleJson<HealthResponse>(res);
}

export function uploadWithProgress(
  file: File,
  onProgress: (pct: number) => void
): Promise<OcrExtractionResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE}/api/documents/extract`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        const pct = Math.min(92, Math.round((e.loaded / e.total) * 90));
        onProgress(pct);
      }
    };
    xhr.onload = () => {
      onProgress(100);
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText) as OcrExtractionResponse);
        } catch {
          reject(new FormSenseApiError('Invalid JSON response from OCR service.', 'OCR_INVALID_RESPONSE'));
        }
      } else {
        try {
          const err = JSON.parse(xhr.responseText);
          reject(
            new FormSenseApiError(
              err?.detail || `OCR upload failed (${xhr.status})`,
              err?.code || 'OCR_ERROR',
              xhr.status
            )
          );
        } catch {
          reject(new FormSenseApiError(`Upload failed (${xhr.status})`, 'OCR_ERROR', xhr.status));
        }
      }
    };
    xhr.onerror = () =>
      reject(
        new FormSenseApiError(
          'Network error contacting FormSense OCR backend. Verify FastAPI is running on port 8000.',
          'NETWORK_ERROR'
        )
      );
    const formData = new FormData();
    formData.append('file', file);
    xhr.send(formData);
  });
}

export async function analyzeDocument(params: {
  document_id: string;
  filename: string;
  extracted_text: string;
  target_language: LanguageCode;
  is_demo: boolean;
  image_base64?: string;
  mime_type?: string;
  unreadable_or_unclear?: boolean;
  preferEdgeFunctions?: boolean;
}): Promise<AnalyzeDocumentResponse> {
  if (!params.is_demo && isSupabaseConfigured && params.preferEdgeFunctions !== false) {
    const edgeRes = await invokeEdgeFunction<AnalyzeDocumentResponse>('analyze-document', {
      document_id: params.document_id,
      filename: params.filename,
      extracted_text: params.extracted_text,
      target_language: params.target_language,
      image_base64: params.image_base64,
      mime_type: params.mime_type,
      unreadable_or_unclear: params.unreadable_or_unclear,
    });
    if (!edgeRes || !Array.isArray(edgeRes.fields)) {
      throw new FormSenseApiError(
        'Edge function analyze-document returned an invalid schema.',
        'GEMINI_INVALID_JSON'
      );
    }
    return edgeRes;
  }

  const res = await fetch(`${API_BASE}/api/documents/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return handleJson<AnalyzeDocumentResponse>(res);
}

export async function explainSingleField(params: {
  field_name: string;
  document_context: string;
  target_language: LanguageCode;
  is_demo: boolean;
  preferEdgeFunctions?: boolean;
}): Promise<{
  field_name: string;
  simple_explanation: string;
  kannada_explanation: string;
  selected_language_explanation: string;
  example: string;
  mandatory: 'mandatory' | 'optional' | 'unknown';
  instructions: string;
  common_mistakes: string;
  preserved_term?: string;
  mode?: string;
}> {
  if (!params.is_demo && isSupabaseConfigured && params.preferEdgeFunctions !== false) {
    return invokeEdgeFunction('explain-field', {
      field_name: params.field_name,
      document_context: params.document_context,
      target_language: params.target_language,
    });
  }

  const res = await fetch(`${API_BASE}/api/documents/explain-field`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return handleJson(res);
}

export async function translateDocumentFields(params: {
  target_language: LanguageCode;
  fields: FormFieldExplanation[];
  instructions: string[];
  checklist: ChecklistDocumentItem[];
  summary: string;
  is_demo: boolean;
  preferEdgeFunctions?: boolean;
}): Promise<{
  target_language: LanguageCode;
  translation_mode: string;
  summary: string;
  fields: FormFieldExplanation[];
  instructions: string[];
  checklist: ChecklistDocumentItem[];
}> {
  if (!params.is_demo && isSupabaseConfigured && params.preferEdgeFunctions !== false) {
    const edgeRes = await invokeEdgeFunction<{
      target_language: LanguageCode;
      translation_mode: string;
      summary: string;
      field_explanations: Array<{ id: string; text: string }>;
      instructions: string[];
      checklist_names: Array<{ id: string; name: string }>;
    }>('translate-content', {
      target_language: params.target_language,
      summary: params.summary,
      fields: params.fields.map((f) => ({
        id: f.id,
        original_field: f.original_field,
        simple_explanation: f.simple_explanation,
      })),
      instructions: params.instructions,
      checklist: params.checklist.map((c) => ({ id: c.id, name: c.name })),
    });

    const trMap = new Map(edgeRes.field_explanations.map((x) => [x.id, x.text]));
    const chkMap = new Map(edgeRes.checklist_names.map((x) => [x.id, x.name]));
    return {
      target_language: edgeRes.target_language,
      translation_mode: edgeRes.translation_mode || 'gemini',
      summary: edgeRes.summary,
      fields: params.fields.map((f) => ({
        ...f,
        selected_language_code: edgeRes.target_language,
        selected_language_explanation: trMap.get(f.id) || f.simple_explanation,
      })),
      instructions: edgeRes.instructions,
      checklist: params.checklist.map((c) => ({
        ...c,
        translated_name: chkMap.get(c.id) || c.translated_name,
      })),
    };
  }

  const res = await fetch(`${API_BASE}/api/translate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return handleJson(res);
}

export async function runDocumentChecker(params: {
  extracted_text: string;
  available_documents: string[];
  target_language: LanguageCode;
}): Promise<{
  required_documents: Array<{ id: string; name: string; reason_from_form: string }>;
  optional_documents: Array<{ id: string; name: string; reason_from_form: string }>;
  unclear_requirements: Array<{ id: string; name: string; reason_from_form: string }>;
  missing_documents: string[];
  summary: string;
}> {
  return invokeEdgeFunction('document-checker', params);
}

export async function checkEligibility(params: {
  document_id: string;
  form_title: string;
  target_language: LanguageCode;
  is_demo: boolean;
  criteria: EligibilityCriterion[];
  applicant_profile: Record<string, unknown>;
  preferEdgeFunctions?: boolean;
}): Promise<EligibilityCheckResponse> {
  if (!params.is_demo && isSupabaseConfigured && params.preferEdgeFunctions !== false) {
    return invokeEdgeFunction<EligibilityCheckResponse>('eligibility-checker', {
      form_title: params.form_title,
      target_language: params.target_language,
      criteria: params.criteria,
      applicant_profile: params.applicant_profile,
    });
  }

  const res = await fetch(`${API_BASE}/api/eligibility/check`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return handleJson<EligibilityCheckResponse>(res);
}

export async function askAssistant(params: {
  document_id: string;
  filename: string;
  extracted_text: string;
  target_language: LanguageCode;
  question: string;
  fields: FormFieldExplanation[];
  checklist: ChecklistDocumentItem[];
  history: ChatMessage[];
  is_demo: boolean;
  preferEdgeFunctions?: boolean;
}): Promise<{
  answer: string;
  mode: string;
  target_language: LanguageCode;
  grounded_references: string[];
}> {
  if (!params.is_demo && isSupabaseConfigured && params.preferEdgeFunctions !== false) {
    return invokeEdgeFunction('formsense-chat', {
      filename: params.filename,
      extracted_text: params.extracted_text,
      target_language: params.target_language,
      question: params.question,
      fields: params.fields,
      checklist: params.checklist,
      history: params.history,
    });
  }

  const res = await fetch(`${API_BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return handleJson(res);
}

export async function downloadPdfReport(params: {
  document_name: string;
  form_title: string;
  selected_language: LanguageCode;
  summary: string;
  fields: FormFieldExplanation[];
  checklist: ChecklistDocumentItem[];
  important_instructions: string[];
  eligibility_summary?: string | null;
  eligibility_evaluations?: unknown[];
  completed_steps: number[];
}): Promise<Blob> {
  const res = await fetch(`${API_BASE}/api/reports/pdf`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    throw new FormSenseApiError('Could not generate PDF report.', 'PDF_ERROR', res.status);
  }
  return res.blob();
}

export async function fetchDemoSampleOcr(): Promise<OcrExtractionResponse> {
  const res = await fetch(`${API_BASE}/api/demo/sample-ocr`);
  return handleJson<OcrExtractionResponse>(res);
}

export function getDemoSampleImageUrl(): string {
  return `${API_BASE}/api/demo/sample-image`;
}
