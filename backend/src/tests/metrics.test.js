const test = require("node:test");
const assert = require("node:assert/strict");
const { extractMetrics } = require("../services/metricsService");

test("extractMetrics builds language distribution and profile", () => {
  const profile = {
    login: "demo",
    public_repos: 2,
    followers: 3,
    following: 4,
    avatar_url: "https://example.com",
    html_url: "https://github.com/demo",
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-02T00:00:00Z",
  };
  const repos = [
    { language: "JavaScript", stargazers_count: 2, forks_count: 1, pushed_at: new Date().toISOString() },
    { language: "Python", stargazers_count: 1, forks_count: 0, pushed_at: new Date().toISOString() },
  ];
  const events = [{ type: "PushEvent", repo: { name: "demo/a" }, created_at: "2025-01-01T00:00:00Z" }];

  const result = extractMetrics(profile, repos, events);
  assert.equal(result.metrics.totalRepos, 2);
  assert.equal(result.metrics.repoStars, 3);
  assert.equal(result.metrics.topLanguages.length, 2);
  assert.equal(result.profile.login, "demo");
});
