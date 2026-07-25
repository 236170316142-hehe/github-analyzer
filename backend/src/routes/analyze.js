const express = require("express");
const { z } = require("zod");
const { getUserBundle } = require("../services/githubService");
const { extractMetrics } = require("../services/metricsService");
const { getCachedAnalysis, setCachedAnalysis } = require("../services/cacheService");
const { buildGitHubOnlyAnalysis, buildRepoInsights } = require("../services/analysisService");

const router = express.Router();
const requestSchema = z.object({
  username: z.string().min(1).max(39),
});

router.post("/", async (req, res, next) => {
  try {
    const { username } = requestSchema.parse(req.body);
    const cached = getCachedAnalysis(username);
    if (cached) {
      return res.json({ ...cached, fromCache: true });
    }

    const startedAt = Date.now();
    const bundle = await getUserBundle(username);
    const extracted = extractMetrics(bundle.profile, bundle.repos, bundle.events);
    const analysis = buildGitHubOnlyAnalysis(username, extracted);

    const payload = {
      username,
      generatedAt: new Date().toISOString(),
      timingMs: Date.now() - startedAt,
      profile: extracted.profile,
      metrics: extracted.metrics,
      sampledRepos: extracted.sampledRepos,
      repoInsights: buildRepoInsights(extracted.sampledRepos),
      recentActivity: extracted.recentActivity,
      analysis,
      fromCache: false,
    };
    setCachedAnalysis(username, payload);

    return res.json(payload);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
