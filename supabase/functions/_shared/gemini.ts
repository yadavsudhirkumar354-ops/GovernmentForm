// Shared Gemini Developer API helper for FormSense Supabase Edge Functions
// Uses Deno.env.get("GEMINI_API_KEY") and Deno.env.get("GEMINI_MODEL") strictly on the server.

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  kn: "Kannada",
  hi: "Hindi",
  ta: "Tamil",
  te: "Telugu",
  ml: "Malayalam",
  mr: "Marathi",
  bn: "Bengali",
  gu: "Gujarati",
};

export class GeminiEdgeError extends Error {
  status: number;
  code: string;
  constructor(message: string, status: number, code: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

export function errorResponse(err: unknown): Response {
  if (err instanceof GeminiEdgeError) {
    return jsonResponse(
      { error: err.message, code: err.code },
      err.status
    );
  }
  const msg = err instanceof Error ? err.message : "Unexpected server error.";
  return jsonResponse({ error: msg, code: "INTERNAL_ERROR" }, 500);
}

export interface GeminiPart {
  text?: string;
  inlineData?: {
    mimeType: string;
    data: string;
  };
}

export async function callGeminiJson<T>(
  systemPrompt: string,
  parts: GeminiPart[],
  temperature = 0.15
): Promise<{ data: T; model: string }> {
  const apiKey = Deno.env.get("GEMINI_API_KEY")?.trim();
  if (!apiKey) {
    throw new GeminiEdgeError(
      "GEMINI_API_KEY secret is not configured in Supabase Edge Function secrets.",
      503,
      "GEMINI_NOT_CONFIGURED"
    );
  }

  const model = (Deno.env.get("GEMINI_MODEL")?.trim() || "gemini-3.5-flash-lite").replace(/^models\//, "");
  const candidateModels = model === "gemini-3.5-flash" ? [model] : [model, "gemini-3.5-flash"];

  let usedModel = model;
  let resp: Response | null = null;
  for (const activeModel of candidateModels) {
    usedModel = activeModel;
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(activeModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        resp = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts }],
            generationConfig: {
              temperature,
              responseMimeType: "application/json",
            },
          }),
        });
      } catch (netErr) {
        if (attempt < 1) {
          await new Promise((r) => setTimeout(r, 1000));
          continue;
        }
        throw new GeminiEdgeError(
          `Network error reaching Google Gemini API: ${netErr instanceof Error ? netErr.message : "Connection failed"}`,
          502,
          "GEMINI_NETWORK_ERROR"
        );
      }

      if ([500, 502, 503].includes(resp.status)) {
        if (attempt < 1) {
          await new Promise((r) => setTimeout(r, 1200));
          continue;
        }
        break;
      }
      break;
    }
    if (resp && ![500, 502, 503].includes(resp.status)) {
      break;
    }
  }

  if (!resp) {
    throw new GeminiEdgeError("Failed to contact Gemini API.", 502, "GEMINI_NETWORK_ERROR");
  }

  if (!resp.ok) {
    const rawErr = await resp.text();
    const lower = rawErr.toLowerCase();
    if (resp.status === 400 && (lower.includes("api key") || lower.includes("api_key_invalid"))) {
      throw new GeminiEdgeError(
        "Invalid Gemini API key. Check your GEMINI_API_KEY secret in Supabase.",
        401,
        "GEMINI_INVALID_KEY"
      );
    }
    if (resp.status === 401 || resp.status === 403) {
      throw new GeminiEdgeError(
        "Gemini API key was rejected or lacks permission for this model.",
        401,
        "GEMINI_INVALID_KEY"
      );
    }
    if (resp.status === 429 || lower.includes("quota") || lower.includes("resource_exhausted")) {
      throw new GeminiEdgeError(
        "Gemini API quota exceeded or rate limit reached. Please wait a moment and retry.",
        429,
        "GEMINI_QUOTA_EXCEEDED"
      );
    }
    throw new GeminiEdgeError(
      `Gemini API error (${resp.status}): ${rawErr.slice(0, 240)}`,
      502,
      "GEMINI_UPSTREAM_ERROR"
    );
  }

  let payload: Record<string, unknown>;
  try {
    payload = await resp.json();
  } catch {
    throw new GeminiEdgeError("Invalid JSON envelope returned by Gemini API.", 502, "GEMINI_INVALID_RESPONSE");
  }

  const candidates = payload?.candidates as Array<{ content?: { parts?: Array<{ text?: string }> } }> | undefined;
  const rawText = candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText || typeof rawText !== "string") {
    throw new GeminiEdgeError(
      "Gemini returned an empty or blocked response. Please verify the document clarity and retry.",
      502,
      "GEMINI_EMPTY_RESPONSE"
    );
  }

  let cleaned = rawText.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  }
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  try {
    const parsed = JSON.parse(cleaned) as T;
    return { data: parsed, model: usedModel };
  } catch {
    throw new GeminiEdgeError(
      "Gemini returned malformed JSON that failed validation. Please retry.",
      502,
      "GEMINI_INVALID_JSON"
    );
  }
}
