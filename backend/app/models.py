from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


LanguageCode = Literal["en", "kn", "hi", "ta", "te", "ml", "mr", "bn", "gu"]

SUPPORTED_LANGUAGES: Dict[str, Dict[str, str]] = {
    "en": {"name": "English", "native": "English"},
    "kn": {"name": "Kannada", "native": "ಕನ್ನಡ"},
    "hi": {"name": "Hindi", "native": "हिन्दी"},
    "ta": {"name": "Tamil", "native": "தமிழ்"},
    "te": {"name": "Telugu", "native": "తెలుగు"},
    "ml": {"name": "Malayalam", "native": "മലയാളം"},
    "mr": {"name": "Marathi", "native": "मराठी"},
    "bn": {"name": "Bengali", "native": "বাংলা"},
    "gu": {"name": "Gujarati", "native": "ગુજરાતી"},
}


class ExtractedStructure(BaseModel):
    headings: List[str] = Field(default_factory=list)
    labels: List[str] = Field(default_factory=list)
    fields: List[str] = Field(default_factory=list)
    instructions: List[str] = Field(default_factory=list)
    checkboxes: List[str] = Field(default_factory=list)


class OcrExtractionResponse(BaseModel):
    document_id: str
    filename: str
    file_type: str
    page_count: int
    ocr_engine_used: str
    detected_language: str
    detected_language_name: str
    average_confidence: float
    unreadable_or_unclear: bool = False
    clarity_warning: Optional[str] = None
    extracted_text: str
    structure: ExtractedStructure
    preview_images: List[str] = Field(default_factory=list)
    processing_ms: int
    is_demo: bool = False


class FormFieldExplanation(BaseModel):
    id: str
    original_field: str
    section: str = "General Information"
    simple_explanation: str
    kannada_explanation: str
    selected_language_explanation: str
    selected_language_code: LanguageCode = "en"
    example: str
    mandatory_status: Literal["mandatory", "optional", "not_specified"] = "not_specified"
    instructions: str
    common_mistakes: str
    source_excerpt: Optional[str] = None
    preserved_term: Optional[str] = None


class ChecklistDocumentItem(BaseModel):
    id: str
    name: str
    requirement_type: Literal["required", "optional", "unclear"]
    reason_from_form: str
    status: Literal["missing", "available", "pending", "uploaded"] = "missing"
    translated_name: Optional[str] = None


class EligibilityCriterion(BaseModel):
    id: str
    criterion_name: str
    stated_rule: str
    simple_explanation: str
    user_field_key: Optional[str] = None


class OfficialSource(BaseModel):
    title: str
    url: str
    note: str


class AnalyzeDocumentRequest(BaseModel):
    document_id: str
    filename: str
    extracted_text: str
    target_language: LanguageCode = "kn"
    is_demo: bool = False
    image_base64: Optional[str] = None
    mime_type: Optional[str] = None
    unreadable_or_unclear: bool = False


class ExplainFieldRequest(BaseModel):
    field_name: str
    document_context: str = ""
    target_language: LanguageCode = "kn"
    is_demo: bool = False


class ExplainFieldResponse(BaseModel):
    field_name: str
    simple_explanation: str
    kannada_explanation: str
    selected_language_explanation: str
    example: str
    mandatory: Literal["mandatory", "optional", "unknown"] = "unknown"
    instructions: str
    common_mistakes: str
    preserved_term: Optional[str] = None
    mode: str = "gemini"


class AnalyzeDocumentResponse(BaseModel):
    document_id: str
    filename: str
    form_title: str
    form_category: str
    analysis_mode: Literal["gemini", "openai", "local_rule_based", "demo"]
    target_language: LanguageCode
    summary: str
    fields: List[FormFieldExplanation]
    checklist: List[ChecklistDocumentItem]
    important_instructions: List[str]
    eligibility_criteria: List[EligibilityCriterion]
    official_sources: List[OfficialSource]
    disclaimer: str


class TranslateRequest(BaseModel):
    target_language: LanguageCode
    fields: List[FormFieldExplanation]
    instructions: List[str] = Field(default_factory=list)
    checklist: List[ChecklistDocumentItem] = Field(default_factory=list)
    summary: str = ""
    is_demo: bool = False


class TranslateResponse(BaseModel):
    target_language: LanguageCode
    translation_mode: Literal["gemini", "openai", "demo_dictionary", "glossary_fallback"]
    summary: str
    fields: List[FormFieldExplanation]
    instructions: List[str]
    checklist: List[ChecklistDocumentItem]


class EligibilityCheckRequest(BaseModel):
    document_id: str
    form_title: str
    target_language: LanguageCode = "en"
    is_demo: bool = False
    criteria: List[EligibilityCriterion] = Field(default_factory=list)
    applicant_profile: Dict[str, Any] = Field(default_factory=dict)


class CriterionEvaluation(BaseModel):
    id: str
    criterion_name: str
    stated_rule: str
    simple_explanation: str
    status: Literal[
        "eligible_based_on_info",
        "potentially_eligible",
        "not_enough_info",
        "appears_not_met",
    ]
    explanation: str


class EligibilityCheckResponse(BaseModel):
    overall_status: Literal[
        "eligible_based_on_info",
        "potentially_eligible",
        "not_enough_info",
        "appears_not_met",
    ]
    overall_label: str
    summary: str
    missing_information: List[str]
    evaluations: List[CriterionEvaluation]
    official_sources: List[OfficialSource]
    disclaimer: str


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    document_id: str
    filename: str
    extracted_text: str
    target_language: LanguageCode = "en"
    question: str
    fields: List[FormFieldExplanation] = Field(default_factory=list)
    checklist: List[ChecklistDocumentItem] = Field(default_factory=list)
    history: List[ChatMessage] = Field(default_factory=list)
    is_demo: bool = False


class ChatResponse(BaseModel):
    answer: str
    mode: Literal["gemini", "openai", "grounded_local", "demo"]
    target_language: LanguageCode
    grounded_references: List[str] = Field(default_factory=list)


class PdfReportRequest(BaseModel):
    document_name: str
    form_title: str
    selected_language: LanguageCode = "en"
    summary: str = ""
    fields: List[FormFieldExplanation] = Field(default_factory=list)
    checklist: List[ChecklistDocumentItem] = Field(default_factory=list)
    important_instructions: List[str] = Field(default_factory=list)
    eligibility_summary: Optional[str] = None
    eligibility_evaluations: List[CriterionEvaluation] = Field(default_factory=list)
    completed_steps: List[int] = Field(default_factory=list)
