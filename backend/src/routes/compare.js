const express = require("express");
const { z } = require("zod");
const { getUserBundle } = require("../services/githubService");
const { extractMetrics } = require("../services/metricsService");
const { buildGitHubOnlyAnalysis, buildComparisonInsights, buildRepoInsights } = require("../services/analysisService");

const router = express.Router();

const compareSchema = z.object({
  usernameA: z.string().min(1).max(39),
  usernameB: z.string().min(1).max(39),
});

router.post("/", async (req, res, next) => {
  try {
    const { usernameA, usernameB } = compareSchema.parse(req.body);
    if (usernameA.toLowerCase() === usernameB.toLowerCase()) {
      return res.status(400).json({ error: "Please enter two different GitHub usernames." });
    }

    const startedAt = Date.now();
    const [bundleA, bundleB] = await Promise.all([getUserBundle(usernameA), getUserBundle(usernameB)]);
    const extractedA = extractMetrics(bundleA.profile, bundleA.repos, bundleA.events);
    const extractedB = extractMetrics(bundleB.profile, bundleB.repos, bundleB.events);

    const userA = {
      username: usernameA,
      profile: extractedA.profile,
      metrics: extractedA.metrics,
      sampledRepos: extractedA.sampledRepos,
      repoInsights: buildRepoInsights(extractedA.sampledRepos),
      analysis: buildGitHubOnlyAnalysis(usernameA, extractedA),
    };

    const userB = {
      username: usernameB,
      profile: extractedB.profile,
      metrics: extractedB.metrics,
      sampledRepos: extractedB.sampledRepos,
      repoInsights: buildRepoInsights(extractedB.sampledRepos),
      analysis: buildGitHubOnlyAnalysis(usernameB, extractedB),
    };

    const comparison = buildComparisonInsights(userA, userB);
    return res.json({
      generatedAt: new Date().toISOString(),
      timingMs: Date.now() - startedAt,
      users: [userA, userB],
      comparison,
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
