export type LanguageCode = 'en' | 'kn' | 'hi' | 'ta' | 'te' | 'ml' | 'mr' | 'bn' | 'gu';

export interface LanguageOption {
  code: LanguageCode;
  name: string;
  native: string;
  sample: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', native: 'English', sample: 'Simple & clear explanations' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', sample: 'ಸರಳ ಕನ್ನಡ ವಿವರಣೆ' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', sample: 'सरल हिन्दी मार्गदर्शन' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', sample: 'எளிய தமிழ் விளக்கம்' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', sample: 'సరళమైన తెలుగు వివరణ' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം', sample: 'ലളിതമായ മലയാളം' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', sample: 'सोपे मराठी मार्गदर्शन' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', sample: 'সহজ বাংলা ব্যাখ্যা' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', sample: 'સરળ ગુજરાતી સમજૂતી' },
];

export interface ExtractedStructure {
  headings: string[];
  labels: string[];
  fields: string[];
  instructions: string[];
  checkboxes: string[];
}

export interface OcrExtractionResponse {
  document_id: string;
  filename: string;
  file_type: string;
  page_count: number;
  ocr_engine_used: string;
  detected_language: string;
  detected_language_name: string;
  average_confidence: number;
  unreadable_or_unclear: boolean;
  clarity_warning?: string | null;
  extracted_text: string;
  structure: ExtractedStructure;
  preview_images: string[];
  processing_ms: number;
  is_demo: boolean;
}

export interface FormFieldExplanation {
  id: string;
  original_field: string;
  section: string;
  simple_explanation: string;
  kannada_explanation: string;
  selected_language_explanation: string;
  selected_language_code: LanguageCode;
  example: string;
  mandatory_status: 'mandatory' | 'optional' | 'not_specified';
  instructions: string;
  common_mistakes: string;
  source_excerpt?: string | null;
  preserved_term?: string | null;
}

export interface ChecklistDocumentItem {
  id: string;
  name: string;
  requirement_type: 'required' | 'optional' | 'unclear';
  reason_from_form: string;
  status: 'missing' | 'available' | 'pending' | 'uploaded';
  translated_name?: string | null;
}

export interface EligibilityCriterion {
  id: string;
  criterion_name: string;
  stated_rule: string;
  simple_explanation: string;
  user_field_key?: string | null;
}

export interface OfficialSource {
  title: string;
  url: string;
  note: string;
}

export interface AnalyzeDocumentResponse {
  document_id: string;
  filename: string;
  form_title: string;
  form_category: string;
  analysis_mode: 'gemini' | 'openai' | 'local_rule_based' | 'demo';
  gemini_model?: string;
  target_language: LanguageCode;
  summary: string;
  fields: FormFieldExplanation[];
  checklist: ChecklistDocumentItem[];
  important_instructions: string[];
  eligibility_criteria: EligibilityCriterion[];
  official_sources: OfficialSource[];
  disclaimer: string;
}

export interface CriterionEvaluation {
  id: string;
  criterion_name: string;
  stated_rule: string;
  simple_explanation: string;
  status:
    | 'eligible_based_on_info'
    | 'potentially_eligible'
    | 'not_enough_info'
    | 'appears_not_met';
  explanation: string;
}

export interface EligibilityCheckResponse {
  overall_status:
    | 'eligible_based_on_info'
    | 'potentially_eligible'
    | 'not_enough_info'
    | 'appears_not_met';
  overall_label: string;
  summary: string;
  missing_information: string[];
  evaluations: CriterionEvaluation[];
  official_sources: OfficialSource[];
  disclaimer: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  grounded_references?: string[];
  mode?: string;
}

export interface DocumentSessionRecord {
  id: string;
  createdAt: string;
  storagePath?: string | null;
  ocr: OcrExtractionResponse;
  analysis: AnalyzeDocumentResponse;
  checklist: ChecklistDocumentItem[];
  bookmarkedFieldIds: string[];
  completedSteps: number[];
  eligibilityResult?: EligibilityCheckResponse | null;
  status: 'awaiting_review' | 'completed';
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  action: string;
  detail: string;
}

export type AppView =
  | 'landing'
  | 'dashboard'
  | 'upload'
  | 'fields'
  | 'checklist'
  | 'eligibility'
  | 'assistant'
  | 'tracker'
  | 'history'
  | 'privacy';
