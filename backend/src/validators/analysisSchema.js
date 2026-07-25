const { z } = require("zod");

const analysisResponseSchema = z.object({
  archetype: z.string(),
  confidence: z.number().min(0).max(1),
  strengths: z.array(z.string()).min(1).max(8),
  risks: z.array(z.string()).max(8),
  recommendations: z.array(z.string()).min(1).max(10),
  summary: z.string().min(20).max(2000),
  resume: z.object({
    headline: z.string().min(5).max(160),
    professionalSummary: z.string().min(30).max(1200),
    keySkills: z.array(z.string()).min(3).max(20),
    highlights: z.array(z.string()).min(2).max(10),
  }),
});

module.exports = { analysisResponseSchema };
