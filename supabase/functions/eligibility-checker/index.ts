import {
  callGeminiJson,
  corsHeaders,
  errorResponse,
  GeminiEdgeError,
  jsonResponse,
  LANGUAGE_NAMES,
} from "../_shared/gemini.ts";

interface EligibilityBody {
  form_title: string;
  target_language?: string;
  criteria: Array<{
    id: string;
    criterion_name: string;
    stated_rule: string;
    simple_explanation?: string;
  }>;
  applicant_profile: Record<string, unknown>;
}

interface GeminiEligibilityResult {
  overall_status:
    | "eligible_based_on_info"
    | "potentially_eligible"
    | "not_enough_info"
    | "appears_not_met";
  overall_label: string;
  summary: string;
  missing_information: string[];
  evaluations: Array<{
    id: string;
    criterion_name: string;
    stated_rule: string;
    simple_explanation: string;
    status:
      | "eligible_based_on_info"
      | "potentially_eligible"
      | "not_enough_info"
      | "appears_not_met";
    explanation: string;
  }>;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = (await req.json()) as EligibilityBody;
    const langCode = body.target_language || "en";
    const langName = LANGUAGE_NAMES[langCode] || "English";

    if (!Array.isArray(body.criteria) || body.criteria.length === 0) {
      return jsonResponse({
        overall_status: "not_enough_info",
        overall_label: "Not enough information",
        summary:
          "No explicit eligibility criteria were found in this form. FormSense never invents scheme rules—please check the official government notification.",
        missing_information: ["Published official eligibility rules for this form"],
        evaluations: [],
        disclaimer:
          "Guidance only: FormSense never guarantees eligibility or approval and never fabricates official rules.",
      });
    }

    const systemPrompt = `You are FormSense Eligibility Guidance Assistant.
Compare the applicant's provided details strictly against the supplied stated criteria.
NEVER invent scheme requirements, deadlines, or official URLs. NEVER guarantee approval.
Respond in ${langName} for explanations and summary.
Valid statuses: "eligible_based_on_info", "potentially_eligible", "not_enough_info", "appears_not_met".
Return strict JSON:
{
  "overall_status": "eligible_based_on_info | potentially_eligible | not_enough_info | appears_not_met",
  "overall_label": "human-readable status label",
  "summary": "clear explanation",
  "missing_information": ["string"],
  "evaluations": [
    {
      "id": "criterion id",
      "criterion_name": "string",
      "stated_rule": "exact stated rule",
      "simple_explanation": "plain language rule",
      "status": "eligible_based_on_info | potentially_eligible | not_enough_info | appears_not_met",
      "explanation": "comparison result"
    }
  ]
}`;

    const { data, model } = await callGeminiJson<GeminiEligibilityResult>(systemPrompt, [
      {
        text: JSON.stringify({
          form_title: body.form_title,
          criteria: body.criteria,
          applicant_profile: body.applicant_profile,
        }),
      },
    ]);

    if (!data || !Array.isArray(data.evaluations)) {
      throw new GeminiEdgeError("Invalid eligibility JSON from Gemini.", 502, "GEMINI_INVALID_JSON");
    }

    return jsonResponse({
      ...data,
      gemini_model: model,
      disclaimer:
        "Guidance Only: Based strictly on the details you entered and stated form criteria. Final verification rests with the official authority.",
    });
  } catch (err) {
    return errorResponse(err);
  }
});
