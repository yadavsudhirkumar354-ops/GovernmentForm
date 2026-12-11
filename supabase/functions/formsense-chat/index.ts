import {
  callGeminiJson,
  corsHeaders,
  errorResponse,
  GeminiEdgeError,
  jsonResponse,
  LANGUAGE_NAMES,
} from "../_shared/gemini.ts";

interface ChatBody {
  filename: string;
  extracted_text: string;
  target_language?: string;
  question: string;
  fields?: unknown[];
  checklist?: unknown[];
  history?: Array<{ role: string; content: string }>;
}

interface GeminiChatResult {
  answer: string;
  grounded_references: string[];
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = (await req.json()) as ChatBody;
    const question = (body.question || "").trim();
    if (!question) {
      throw new GeminiEdgeError("Please enter a question.", 400, "EMPTY_QUESTION");
    }

    const qLower = question.toLowerCase();
    let langCode = body.target_language || "kn";
    if (qLower.includes("kannada") || question.includes("ಕನ್ನಡ")) langCode = "kn";
    else if (qLower.includes("english")) langCode = "en";
    const langName = LANGUAGE_NAMES[langCode] || "Kannada";

    const systemPrompt = `You are FormSense Assistant, a citizen-friendly AI guide for government and scholarship forms.
Answer strictly using the currently uploaded document "${body.filename}".
Respond clearly in ${langName} (${langCode}). Preserve essential official terms (like Aadhaar, IFSC, DBT, Income Certificate, RD Number) alongside translations.
If something is NOT specified in the uploaded document (such as an unprinted deadline or extra requirement), explicitly say it is not specified in the form—never invent facts or guarantee approval.
Return strict JSON:
{
  "answer": "helpful, accurate response",
  "grounded_references": ["short field or section names cited"]
}`;

    const { data, model } = await callGeminiJson<GeminiChatResult>(systemPrompt, [
      {
        text: JSON.stringify({
          filename: body.filename,
          fields: (body.fields || []).slice(0, 25),
          checklist: body.checklist || [],
          extracted_text_excerpt: (body.extracted_text || "").slice(0, 12000),
          recent_history: (body.history || []).slice(-6),
          user_question: question,
        }),
      },
    ]);

    if (!data?.answer) {
      throw new GeminiEdgeError("Gemini chatbot returned an empty answer.", 502, "GEMINI_INVALID_JSON");
    }

    return jsonResponse({
      answer: data.answer,
      grounded_references: Array.isArray(data.grounded_references) ? data.grounded_references.slice(0, 5) : [],
      mode: "gemini",
      gemini_model: model,
      target_language: langCode,
    });
  } catch (err) {
    return errorResponse(err);
  }
});
