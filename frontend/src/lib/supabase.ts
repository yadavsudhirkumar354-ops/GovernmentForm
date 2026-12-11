import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import type {
  ActivityEvent,
  AnalyzeDocumentResponse,
  ChecklistDocumentItem,
  DocumentSessionRecord,
  FormFieldExplanation,
  LanguageCode,
} from '../types/formsense';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

export class FormSenseApiError extends Error {
  code: string;
  status?: number;
  retryable: boolean;

  constructor(message: string, code = 'API_ERROR', status?: number, retryable = true) {
    super(message);
    this.code = code;
    this.status = status;
    this.retryable = retryable;
  }
}

export async function invokeEdgeFunction<T>(
  functionName:
    | 'analyze-document'
    | 'explain-field'
    | 'translate-content'
    | 'document-checker'
    | 'eligibility-checker'
    | 'formsense-chat',
  payload: Record<string, unknown>
): Promise<T> {
  if (!supabase || !SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new FormSenseApiError(
      'Missing Supabase configuration (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).',
      'SUPABASE_NOT_CONFIGURED',
      400,
      false
    );
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData?.session?.access_token || SUPABASE_ANON_KEY;

  let resp: Response;
  try {
    resp = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/functions/v1/${functionName}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    throw new FormSenseApiError(
      `Network failure reaching Supabase Edge Function '${functionName}': ${
        err instanceof Error ? err.message : 'Connection failed'
      }`,
      'NETWORK_ERROR',
      0,
      true
    );
  }

  let parsed: Record<string, unknown> | null = null;
  try {
    parsed = (await resp.json()) as Record<string, unknown>;
  } catch {
    throw new FormSenseApiError(
      `Invalid response from Edge Function '${functionName}' (HTTP ${resp.status}).`,
      'INVALID_RESPONSE',
      resp.status,
      true
    );
  }

  if (!resp.ok) {
    const code = String(parsed?.code || 'EDGE_FUNCTION_ERROR');
    const msg = String(parsed?.error || parsed?.message || `Edge function failed (${resp.status})`);
    throw new FormSenseApiError(msg, code, resp.status, code !== 'GEMINI_INVALID_KEY');
  }

  return parsed as T;
}

// --- Supabase Auth Helpers ---

export async function getCurrentUser(): Promise<User | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  return data?.user || null;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  if (!supabase) {
    throw new FormSenseApiError('Supabase is not configured.', 'SUPABASE_NOT_CONFIGURED', 400, false);
  }
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    throw new FormSenseApiError(error?.message || 'Sign in failed.', 'AUTH_ERROR', 401, true);
  }
  return data.user;
}

export async function signUpWithEmail(
  email: string,
  password: string,
  fullName?: string
): Promise<{ user: User | null; needsEmailConfirmation: boolean }> {
  if (!supabase) {
    throw new FormSenseApiError('Supabase is not configured.', 'SUPABASE_NOT_CONFIGURED', 400, false);
  }
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName || email.split('@')[0] } },
  });
  if (error) {
    throw new FormSenseApiError(error.message, 'AUTH_ERROR', 400, true);
  }
  return {
    user: data.user,
    needsEmailConfirmation: !data.session,
  };
}

export async function signOutUser(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

// --- Private Storage Bucket Operations ---

export async function uploadPrivateDocumentFile(
  userId: string,
  docId: string,
  file: File
): Promise<string | null> {
  if (!supabase) return null;
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${userId}/${docId}/${safeName}`;
  const { error } = await supabase.storage
    .from('formsense-documents')
    .upload(path, file, { upsert: true, contentType: file.type });
  if (error) {
    throw new FormSenseApiError(
      `Private storage upload failed: ${error.message}`,
      'STORAGE_UPLOAD_ERROR',
      400,
      true
    );
  }
  return path;
}

// --- 6-Table Supabase Persistence ---

export async function saveSessionToSupabaseDb(
  record: DocumentSessionRecord,
  consented: boolean,
  storagePath?: string | null
): Promise<void> {
  if (!supabase || !consented) return;
  try {
    const user = await getCurrentUser();
    if (!user) return;

    await supabase.from('documents').upsert({
      id: record.id,
      user_id: user.id,
      filename: record.ocr.filename,
      file_type: record.ocr.file_type,
      storage_path: storagePath ?? record.storagePath ?? null,
      page_count: record.ocr.page_count,
      ocr_engine_used: record.ocr.ocr_engine_used,
      detected_language: record.ocr.detected_language,
      average_confidence: record.ocr.average_confidence,
      unreadable_or_unclear: record.ocr.unreadable_or_unclear,
      extracted_text: record.ocr.extracted_text,
      status: record.status,
      created_at: record.createdAt,
    });

    await supabase.from('document_analysis').upsert(
      {
        document_id: record.id,
        user_id: user.id,
        document_title: record.analysis.form_title,
        detected_language: record.ocr.detected_language_name,
        target_language: record.analysis.target_language,
        summary: record.analysis.summary,
        analysis_provider: record.analysis.analysis_mode,
        raw_json: record.analysis,
      },
      { onConflict: 'document_id,user_id' }
    );

    if (record.analysis.fields.length > 0) {
      const rows = record.analysis.fields.map((f: FormFieldExplanation) => ({
        document_id: record.id,
        user_id: user.id,
        field_id: f.id,
        field_name: f.original_field,
        simple_explanation: f.simple_explanation,
        kannada_explanation: f.kannada_explanation,
        selected_language: f.selected_language_code,
        selected_language_explanation: f.selected_language_explanation,
        example: f.example,
        mandatory: f.mandatory_status,
        instructions: f.instructions,
        common_mistakes: f.common_mistakes,
        is_bookmarked: record.bookmarkedFieldIds.includes(f.id),
      }));
      await supabase.from('saved_explanations').upsert(rows, {
        onConflict: 'document_id,user_id,field_id',
      });
    }

    if (record.checklist.length > 0) {
      const chkRows = record.checklist.map((c: ChecklistDocumentItem) => ({
        document_id: record.id,
        user_id: user.id,
        item_id: c.id,
        item_name: c.name,
        requirement_type: c.requirement_type,
        reason_from_form: c.reason_from_form,
        status: c.status,
      }));
      await supabase.from('document_checklists').upsert(chkRows, {
        onConflict: 'document_id,user_id,item_id',
      });
    }
  } catch {
    // Gracefully skip remote sync if schema.sql has not been applied yet
  }
}

export async function saveUserPreferencesToSupabase(prefs: {
  preferred_language: LanguageCode;
  theme: 'light' | 'dark';
  high_contrast: boolean;
  font_scale: 'normal' | 'large' | 'xl';
  store_documents_consent: boolean;
}): Promise<void> {
  if (!supabase) return;
  try {
    const user = await getCurrentUser();
    if (!user) return;
    await supabase.from('user_preferences').upsert({
      user_id: user.id,
      ...prefs,
      updated_at: new Date().toISOString(),
    });
    await supabase
      .from('profiles')
      .update({ preferred_language: prefs.preferred_language, updated_at: new Date().toISOString() })
      .eq('id', user.id);
  } catch {
    // Gracefully skip if schema.sql has not been applied yet
  }
}

export async function fetchUserHistoryFromSupabase(): Promise<DocumentSessionRecord[]> {
  if (!supabase) return [];
  const user = await getCurrentUser();
  if (!user) return [];

  const { data: docs, error } = await supabase
    .from('documents')
    .select('*, document_analysis(*), saved_explanations(*), document_checklists(*)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(15);

  if (error || !docs) return [];

  return docs
    .filter((d) => Array.isArray(d.document_analysis) && d.document_analysis.length > 0)
    .map((d) => {
      const anRow = d.document_analysis[0];
      const raw = (anRow.raw_json || {}) as AnalyzeDocumentResponse;
      const savedExps = (d.saved_explanations || []) as Array<{ field_id: string; is_bookmarked: boolean }>;
      const bookmarkedIds = savedExps.filter((e) => e.is_bookmarked).map((e) => e.field_id);
      const chkRows = (d.document_checklists || []) as Array<{
        item_id: string;
        item_name: string;
        requirement_type: ChecklistDocumentItem['requirement_type'];
        reason_from_form: string;
        status: ChecklistDocumentItem['status'];
      }>;

      return {
        id: d.id,
        createdAt: d.created_at,
        storagePath: d.storage_path,
        ocr: {
          document_id: d.id,
          filename: d.filename,
          file_type: d.file_type,
          page_count: d.page_count || 1,
          ocr_engine_used: d.ocr_engine_used || 'OCR + Gemini',
          detected_language: d.detected_language || 'en',
          detected_language_name: anRow.detected_language || 'English',
          average_confidence: Number(d.average_confidence || 0.9),
          unreadable_or_unclear: Boolean(d.unreadable_or_unclear),
          extracted_text: d.extracted_text || '',
          structure: { headings: [], labels: [], fields: [], instructions: [], checkboxes: [] },
          preview_images: [],
          processing_ms: 0,
          is_demo: false,
        },
        analysis: raw,
        checklist: chkRows.map((c) => ({
          id: c.item_id,
          name: c.item_name,
          requirement_type: c.requirement_type,
          reason_from_form: c.reason_from_form,
          status: c.status,
        })),
        bookmarkedFieldIds: bookmarkedIds,
        completedSteps: [1, 2, 3],
        eligibilityResult: null,
        status: (d.status as 'awaiting_review' | 'completed') || 'awaiting_review',
      };
    });
}

export async function deleteDocumentFromSupabase(docId: string, storagePath?: string | null): Promise<void> {
  if (!supabase) return;
  const user = await getCurrentUser();
  if (!user) return;
  if (storagePath) {
    await supabase.storage.from('formsense-documents').remove([storagePath]);
  }
  await supabase.from('documents').delete().eq('id', docId).eq('user_id', user.id);
}

// --- Local Browser Persistence ---

const HISTORY_STORAGE_KEY = 'formsense_document_history_v1';
const ACTIVITY_STORAGE_KEY = 'formsense_activity_v1';

export function loadLocalHistory(): DocumentSessionRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalHistory(items: DocumentSessionRecord[]): void {
  try {
    const compact = items.slice(0, 15).map((item) => ({
      ...item,
      ocr: {
        ...item.ocr,
        preview_images: item.ocr.preview_images.slice(0, 1),
      },
    }));
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(compact));
  } catch {
    try {
      const stripped = items.slice(0, 10).map((item) => ({
        ...item,
        ocr: { ...item.ocr, preview_images: [] },
      }));
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(stripped));
    } catch {
      // ignore
    }
  }
}

export function clearAllLocalData(): void {
  localStorage.removeItem(HISTORY_STORAGE_KEY);
  localStorage.removeItem(ACTIVITY_STORAGE_KEY);
}

export function loadLocalActivity(): ActivityEvent[] {
  try {
    const raw = localStorage.getItem(ACTIVITY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalActivity(events: ActivityEvent[]): void {
  try {
    localStorage.setItem(ACTIVITY_STORAGE_KEY, JSON.stringify(events.slice(0, 25)));
  } catch {
    // ignore
  }
}
