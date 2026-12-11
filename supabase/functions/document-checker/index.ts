import {
  callGeminiJson,
  corsHeaders,
  errorResponse,
  GeminiEdgeError,
  jsonResponse,
  LANGUAGE_NAMES,
} from "../_shared/gemini.ts";

interface DocumentCheckerBody {
  extracted_text: string;
  available_documents?: string[];
  target_language?: string;
}

interface CheckerResponse {
  required_documents: Array<{ id: string; name: string; reason_from_form: string }>;
  optional_documents: Array<{ id: string; name: string; reason_from_form: string }>;
  unclear_requirements: Array<{ id: string; name: string; reason_from_form: string }>;
  missing_documents: string[];
  summary: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = (await req.json()) as DocumentCheckerBody;
    const text = (body.extracted_text || "").trim();
    const langCode = body.target_language || "kn";
    const langName = LANGUAGE_NAMES[langCode] || "Kannada";

    if (!text) {
      throw new GeminiEdgeError("extracted_text is required.", 400, "EMPTY_DOCUMENT");
    }

    const systemPrompt = `You are FormSense Document Checker.
Extract ONLY supporting documents explicitly required, optional/conditional, or unclear in the uploaded application text.
NEVER assume or invent documents that are not mentioned in the form text.
Compare against the user's currently available documents list to identify missing items.
Respond in ${langName} for the summary while preserving official document names.
Return strict JSON:
{
  "required_documents": [{"id": "req_1", "name": "string", "reason_from_form": "exact reference"}],
  "optional_documents": [{"id": "opt_1", "name": "string", "reason_from_form": "when applicable"}],
  "unclear_requirements": [{"id": "unc_1", "name": "string", "reason_from_form": "why unclear"}],
  "missing_documents": ["string"],
  "summary": "string"
}`;

    const { data, model } = await callGeminiJson<CheckerResponse>(systemPrompt, [
      {
        text: `AVAILABLE USER DOCUMENTS: ${JSON.stringify(body.available_documents || [])}\n\nFORM TEXT:\n${text.slice(0, 18000)}`,
      },
    ]);

    if (!data || !Array.isArray(data.required_documents)) {
      throw new GeminiEdgeError("Invalid document checker JSON from Gemini.", 502, "GEMINI_INVALID_JSON");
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
