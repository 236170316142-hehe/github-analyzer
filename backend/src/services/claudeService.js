const axios = require("axios");
const { analysisResponseSchema } = require("../validators/analysisSchema");

const CLAUDE_URL = "https://api.anthropic.com/v1/messages";
const MODEL = "claude-sonnet-4-20250514";

function parseClaudeText(payload) {
  const textParts = payload?.content?.filter((item) => item.type === "text") || [];
  const text = textParts.map((part) => part.text).join("\n").trim();
  if (!text) throw new Error("Claude returned empty text payload.");
  const parsed = JSON.parse(text);
  return analysisResponseSchema.parse(parsed);
}

async function generateAnalysis(username, extracted) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return analysisResponseSchema.parse({
      archetype: "Data unavailable",
      confidence: 0.32,
      strengths: [
        "GitHub profile and repository metadata were collected successfully",
        "Language and activity trends were extracted from public data",
      ],
      risks: ["Anthropic API key is missing on backend, returning fallback analysis"],
      recommendations: [
        "Set ANTHROPIC_API_KEY in backend environment",
        "Re-run analysis to generate AI resume narrative",
      ],
      summary: `Automated fallback for ${username}. GitHub metrics are available, but AI narrative is disabled until Anthropic credentials are configured.`,
      resume: {
        headline: `${username} - GitHub Contributor`,
        professionalSummary:
          "Public repository and event signals indicate active development behavior. Add Anthropic API credentials to generate a richer summary and role-aligned resume narrative.",
        keySkills: extracted.metrics.topLanguages.map((x) => x.language).slice(0, 8),
        highlights: [
          `${extracted.metrics.totalRepos} analyzed repositories`,
          `${extracted.metrics.activityEventCount} recent public activity events`,
        ],
      },
    });
  }

  const prompt = {
    username,
    extracted,
    instructions: {
      response_format: "strict_json_only",
      output_schema:
        "archetype:string,confidence:number[0..1],strengths:string[],risks:string[],recommendations:string[],summary:string,resume:{headline:string,professionalSummary:string,keySkills:string[],highlights:string[]}",
      constraints: [
        "Do not include markdown",
        "No code fences",
        "Actionable and evidence-based",
      ],
    },
  };

  const response = await axios.post(
    CLAUDE_URL,
    {
      model: MODEL,
      max_tokens: 1000,
      messages: [{ role: "user", content: JSON.stringify(prompt) }],
      system:
        "You are a developer analysis engine. Return only valid JSON matching the schema and grounded in provided metrics.",
    },
    {
      timeout: 12000,
      headers: {
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
    }
  );

  return parseClaudeText(response.data);
}

module.exports = { generateAnalysis };
