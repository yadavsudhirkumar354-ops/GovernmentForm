import {
  callGeminiJson,
  corsHeaders,
  errorResponse,
  GeminiEdgeError,
  jsonResponse,
  LANGUAGE_NAMES,
} from "../_shared/gemini.ts";

interface TranslateBody {
  target_language: string;
  summary?: string;
  fields: Array<{
    id: string;
    original_field: string;
    simple_explanation: string;
  }>;
  instructions?: string[];
  checklist?: Array<{ id: string; name: string }>;
}

interface GeminiTranslationResult {
  summary: string;
  field_explanations: Array<{ id: string; text: string }>;
  instructions: string[];
  checklist_names: Array<{ id: string; name: string }>;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = (await req.json()) as TranslateBody;
    const langCode = body.target_language || "kn";
    const langName = LANGUAGE_NAMES[langCode];
    if (!langName) {
      throw new GeminiEdgeError(`Unsupported language code '${langCode}'.`, 400, "UNSUPPORTED_LANGUAGE");
    }

    const systemPrompt = `Translate FormSense government form guidance accurately into ${langName} (${langCode}).
Preserve original meaning and keep official Indian government terms (such as Aadhaar, IFSC, DBT, OBC/SC/ST, EWS, RD Number) readable alongside translations when useful.
Return strict JSON:
{
  "summary": "translated summary",
  "field_explanations": [{"id": "field_id", "text": "translated explanation"}],
  "instructions": ["translated instruction"],
  "checklist_names": [{"id": "doc_id", "name": "translated document name"}]
}`;

    const { data, model } = await callGeminiJson<GeminiTranslationResult>(systemPrompt, [
      {
        text: JSON.stringify({
          summary: body.summary || "",
          fields: body.fields || [],
          instructions: body.instructions || [],
          checklist: body.checklist || [],
        }),
      },
    ]);

    if (!data || !Array.isArray(data.field_explanations)) {
      throw new GeminiEdgeError(
        "Gemini translation response failed validation.",
        502,
        "GEMINI_INVALID_JSON"
      );
    }

    return jsonResponse({
      target_language: langCode,
      translation_mode: "gemini",
      gemini_model: model,
      summary: data.summary || body.summary || "",
      field_explanations: data.field_explanations,
      instructions: Array.isArray(data.instructions) ? data.instructions : body.instructions || [],
      checklist_names: Array.isArray(data.checklist_names) ? data.checklist_names : [],
    });
  } catch (err) {
    return errorResponse(err);
  }
});
