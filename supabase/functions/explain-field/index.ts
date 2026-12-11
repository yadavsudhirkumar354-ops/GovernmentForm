import {
  callGeminiJson,
  corsHeaders,
  errorResponse,
  GeminiEdgeError,
  jsonResponse,
  LANGUAGE_NAMES,
} from "../_shared/gemini.ts";

interface ExplainFieldBody {
  field_name: string;
  document_context?: string;
  target_language?: string;
}

interface GeminiFieldDetail {
  field_name: string;
  simple_explanation: string;
  kannada_explanation: string;
  selected_language_explanation: string;
  example: string;
  mandatory: "mandatory" | "optional" | "unknown";
  instructions: string;
  common_mistakes: string;
  preserved_term?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = (await req.json()) as ExplainFieldBody;
    const fieldName = (body.field_name || "").trim();
    const langCode = body.target_language || "kn";
    const langName = LANGUAGE_NAMES[langCode] || "Kannada";

    if (!fieldName) {
      throw new GeminiEdgeError("field_name is required.", 400, "INVALID_INPUT");
    }

    const systemPrompt = `You are FormSense, an assistant explaining government application form fields clearly.
Explain ONLY based on the given field label and form context; never invent form deadlines or rules not in the context.
Return JSON:
{
  "field_name": "string",
  "simple_explanation": "clear plain English explanation",
  "kannada_explanation": "clear natural Kannada explanation",
  "selected_language_explanation": "clear explanation in ${langName}",
  "example": "practical example of what to write",
  "mandatory": "mandatory | optional | unknown",
  "instructions": "practical filling tip",
  "common_mistakes": "common error applicants make",
  "preserved_term": "important official term preserved"
}`;

    const { data, model } = await callGeminiJson<GeminiFieldDetail>(systemPrompt, [
      {
        text: `Field Label: ${fieldName}\nTarget Language: ${langName}\nForm Context:\n${(body.document_context || "No additional context provided.").slice(0, 6000)}`,
      },
    ]);

    if (!data?.simple_explanation || !data?.kannada_explanation) {
      throw new GeminiEdgeError(
        "Gemini field explanation missed required English or Kannada fields.",
        502,
        "GEMINI_INVALID_JSON"
      );
    }

    return jsonResponse({
      ...data,
      gemini_model: model,
      target_language: langCode,
    });
  } catch (err) {
    return errorResponse(err);
  }
});
