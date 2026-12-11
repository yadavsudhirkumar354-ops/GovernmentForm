import {
  callGeminiJson,
  corsHeaders,
  errorResponse,
  GeminiEdgeError,
  GeminiPart,
  jsonResponse,
  LANGUAGE_NAMES,
} from "../_shared/gemini.ts";

interface AnalyzeRequestBody {
  document_id?: string;
  filename: string;
  extracted_text?: string;
  target_language?: string;
  image_base64?: string;
  mime_type?: string;
  unreadable_or_unclear?: boolean;
}

interface RawGeminiField {
  id?: string;
  name?: string;
  original_field?: string;
  section?: string;
  simple_explanation?: string;
  kannada_explanation?: string;
  selected_language_explanation?: string;
  example?: string;
  mandatory?: string;
  mandatory_status?: string;
  instructions?: string;
  common_mistakes?: string;
  preserved_term?: string;
}

interface RawGeminiDoc {
  name?: string;
  reason?: string;
}

interface RawGeminiAnalysis {
  document_title?: string;
  detected_language?: string;
  form_category?: string;
  summary?: string;
  fields?: RawGeminiField[];
  required_documents?: Array<string | RawGeminiDoc>;
  optional_documents?: Array<string | RawGeminiDoc>;
  unclear_requirements?: Array<string | RawGeminiDoc>;
  important_instructions?: string[];
  eligibility_criteria?: Array<{
    id?: string;
    criterion_name?: string;
    stated_rule?: string;
    simple_explanation?: string;
    user_field_key?: string | null;
  }>;
  official_sources?: Array<{ title?: string; url?: string; note?: string }>;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = (await req.json()) as AnalyzeRequestBody;
    const filename = (body.filename || "uploaded_form").trim();
    const extractedText = (body.extracted_text || "").trim();
    const langCode = body.target_language || "kn";
    const langName = LANGUAGE_NAMES[langCode] || "Kannada";

    if (!extractedText && !body.image_base64) {
      throw new GeminiEdgeError(
        "No extracted text or document image provided. Upload a readable PDF, JPG, or PNG first.",
        400,
        "EMPTY_DOCUMENT"
      );
    }

    const systemPrompt = `You are FormSense, an accurate government & scholarship form assistant.
Analyze ONLY the supplied document image/PDF and/or OCR extracted text.
NEVER invent missing fields, document requirements, eligibility criteria, deadlines, or official URLs.
If a detail is not stated in the document, mark mandatory as "unknown" or put unclear attachments in "unclear_requirements".
If any part of the image/scan is unreadable, clearly mention that in "summary" and do not guess hidden text.

Return valid JSON strictly matching this schema:
{
  "document_title": "string",
  "detected_language": "string",
  "form_category": "string",
  "summary": "concise overview in ${langName} preserving key official terms",
  "fields": [
    {
      "name": "Original field label from form",
      "section": "Section heading if present",
      "simple_explanation": "Plain English explanation",
      "kannada_explanation": "Accurate Kannada explanation",
      "selected_language_explanation": "Accurate explanation in ${langName}",
      "example": "Concrete example of valid input",
      "mandatory": "mandatory | optional | unknown",
      "instructions": "Practical instruction from form",
      "common_mistakes": "Mistake to avoid",
      "preserved_term": "Key official term preserved (e.g. Aadhaar, IFSC)"
    }
  ],
  "required_documents": [{"name": "Document name", "reason": "Quote or reference from form"}],
  "optional_documents": [{"name": "Document name", "reason": "When applicable per form"}],
  "unclear_requirements": [{"name": "Document or condition", "reason": "Why it is conditional/unclear"}],
  "important_instructions": ["string"],
  "eligibility_criteria": [
    {
      "id": "string",
      "criterion_name": "string",
      "stated_rule": "exact rule from form",
      "simple_explanation": "plain language",
      "user_field_key": "annual_income | previous_percentage | is_resident_enrolled | has_aadhaar_bank | null"
    }
  ],
  "official_sources": [{"title": "string", "url": "https://... ONLY if printed in form", "note": "string"}]
}`;

    const parts: GeminiPart[] = [];
    if (body.image_base64 && body.mime_type) {
      const cleanB64 = body.image_base64.replace(/^data:[^;]+;base64,/, "");
      parts.push({
        inlineData: {
          mimeType: body.mime_type,
          data: cleanB64,
        },
      });
    }

    parts.push({
      text: `Filename: ${filename}\nTarget Language: ${langName} (${langCode})\nUnreadable Flag: ${Boolean(body.unreadable_or_unclear)}\n\nOCR EXTRACTED TEXT:\n${extractedText.slice(0, 22000)}`,
    });

    const { data, model } = await callGeminiJson<RawGeminiAnalysis>(systemPrompt, parts);

    // Validate JSON schema strictly before returning
    if (!data || typeof data !== "object" || !Array.isArray(data.fields)) {
      throw new GeminiEdgeError(
        "Gemini response failed schema validation: missing 'fields' array.",
        502,
        "GEMINI_INVALID_JSON"
      );
    }

    const normalizedFields = data.fields.map((f, idx) => {
      const rawName = (f.name || f.original_field || "").trim();
      const rawMand = (f.mandatory || f.mandatory_status || "unknown").toLowerCase();
      const mandatoryStatus =
        rawMand === "mandatory" ? "mandatory" : rawMand === "optional" ? "optional" : "not_specified";
      return {
        id: f.id || `field_${idx + 1}`,
        original_field: rawName || `Field ${idx + 1}`,
        name: rawName || `Field ${idx + 1}`,
        section: f.section || "Extracted Form Section",
        simple_explanation: f.simple_explanation || "Refer to the original form label.",
        kannada_explanation: f.kannada_explanation || f.simple_explanation || "",
        selected_language_explanation:
          f.selected_language_explanation || f.kannada_explanation || f.simple_explanation || "",
        selected_language_code: langCode,
        example: f.example || "Check supporting documents before entering.",
        mandatory: rawMand === "mandatory" || rawMand === "optional" ? rawMand : "unknown",
        mandatory_status: mandatoryStatus,
        instructions: f.instructions || "Refer to the application instructions.",
        common_mistakes: f.common_mistakes || "Avoid spelling mismatches with official IDs.",
        preserved_term: f.preserved_term || null,
      };
    });

    const mapDocs = (
      items: Array<string | RawGeminiDoc> | undefined,
      reqType: "required" | "optional" | "unclear",
      prefix: string
    ) =>
      (Array.isArray(items) ? items : []).map((item, idx) => {
        if (typeof item === "string") {
          return {
            id: `${prefix}_${idx + 1}`,
            name: item,
            requirement_type: reqType,
            reason_from_form: "Referenced in uploaded application instructions.",
            status: "missing" as const,
          };
        }
        return {
          id: `${prefix}_${idx + 1}`,
          name: item?.name || "Document",
          requirement_type: reqType,
          reason_from_form: item?.reason || "Referenced in uploaded application instructions.",
          status: "missing" as const,
        };
      });

    const requiredDocs = mapDocs(data.required_documents, "required", "req");
    const optionalDocs = mapDocs(data.optional_documents, "optional", "opt");
    const unclearDocs = mapDocs(data.unclear_requirements, "unclear", "unc");

    return jsonResponse({
      document_id: body.document_id || `doc_${crypto.randomUUID().slice(0, 12)}`,
      filename,
      document_title: data.document_title || filename,
      form_title: data.document_title || filename,
      detected_language: data.detected_language || "English",
      form_category: data.form_category || "Government / Scholarship Form",
      analysis_mode: "gemini",
      gemini_model: model,
      target_language: langCode,
      summary: data.summary || "Document analyzed via Google Gemini.",
      fields: normalizedFields,
      required_documents: data.required_documents || [],
      optional_documents: data.optional_documents || [],
      unclear_requirements: data.unclear_requirements || [],
      checklist: [...requiredDocs, ...optionalDocs, ...unclearDocs],
      important_instructions: Array.isArray(data.important_instructions)
        ? data.important_instructions
        : [],
      eligibility_criteria: Array.isArray(data.eligibility_criteria)
        ? data.eligibility_criteria
        : [],
      official_sources: Array.isArray(data.official_sources)
        ? data.official_sources.filter((s) => typeof s?.url === "string" && s.url.startsWith("http"))
        : [],
    });
  } catch (err) {
    return errorResponse(err);
  }
});
