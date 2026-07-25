function buildGitHubOnlyAnalysis(username, extracted) {
  const topLanguageSkills = extracted.metrics.topLanguages
    .map((entry) => entry.language)
    .filter((language) => language && language !== "Unknown");
  const fallbackSkills = ["Git", "GitHub Workflows", "Repository Collaboration"];
  const keySkills = [...new Set([...topLanguageSkills, ...fallbackSkills])].slice(0, 10);

  const strengths = [
    `${extracted.metrics.totalRepos} public repositories analyzed`,
    `${extracted.metrics.activityEventCount} recent public activity events`,
    `${extracted.metrics.activeRepoCount} repositories active in the last 90 days`,
  ];

  const risks = [];
  if (extracted.metrics.activeRepoCount === 0) {
    risks.push("No recently active repositories detected in the last 90 days");
  }
  if (extracted.metrics.totalRepos < 3) {
    risks.push("Small public repository sample can reduce signal confidence");
  }
  if (extracted.metrics.repoStars === 0) {
    risks.push("No starred traction detected across sampled repositories");
  }

  return {
    archetype: extracted.metrics.commitLikeEvents > 20 ? "Active Builder" : "Steady Contributor",
    confidence: extracted.metrics.totalRepos > 5 ? 0.82 : 0.64,
    strengths,
    risks,
    recommendations: [
      "Pin top projects and add concise README outcomes per repository",
      "Increase contribution cadence to maintain stronger activity trend",
      "Showcase impact metrics (users, performance, shipped features) in project docs",
    ],
    summary: `GitHub-only analysis for ${username} based on public repositories, language distribution, and recent activity signals.`,
    resume: {
      headline: `${username} - GitHub Developer Profile`,
      professionalSummary:
        "Technical profile derived from public GitHub repositories and event activity. Summary emphasizes language trends, contribution recency, and repository quality indicators.",
      keySkills,
      highlights: [
        `${extracted.metrics.totalRepos} public repositories`,
        `${extracted.metrics.repoStars} total stars across repositories`,
        `${extracted.metrics.activityEventCount} recent public events analyzed`,
      ],
    },
  };
}

function buildComparisonInsights(userA, userB) {
  const metricsA = userA.metrics;
  const metricsB = userB.metrics;

  const categories = [
    { key: "totalRepos", label: "Repository volume" },
    { key: "repoStars", label: "Community traction (stars)" },
    { key: "activityEventCount", label: "Recent activity events" },
    { key: "activeRepoCount", label: "Recently active repositories" },
  ];

  const winners = categories.map((category) => {
    const left = metricsA[category.key] || 0;
    const right = metricsB[category.key] || 0;
    const winner =
      left === right ? "Tie" : left > right ? userA.username : userB.username;
    return {
      category: category.label,
      winner,
      values: {
        [userA.username]: left,
        [userB.username]: right,
      },
      delta: Math.abs(left - right),
    };
  });

  const insights = winners.map((entry) => {
    if (entry.winner === "Tie") {
      return `${entry.category}: both developers are currently tied.`;
    }
    return `${entry.category}: ${entry.winner} leads by ${entry.delta}.`;
  });

  return { winners, insights };
}

function buildRepoInsights(sampledRepos) {
  const repos = Array.isArray(sampledRepos) ? sampledRepos : [];
  const topStarred = [...repos]
    .sort((a, b) => (b.stars || 0) - (a.stars || 0))
    .slice(0, 6);

  const recentlyUpdated = [...repos]
    .filter((repo) => repo.updatedAt)
    .sort((a, b) => new Date(b.updatedAt).valueOf() - new Date(a.updatedAt).valueOf())
    .slice(0, 6);

  const archivedCount = repos.filter((repo) => repo.archived).length;
  const activeCount = repos.length - archivedCount;
  const withIssues = repos.filter((repo) => (repo.openIssues || 0) > 0).length;

  return {
    totals: {
      sampled: repos.length,
      activeCount,
      archivedCount,
      withIssues,
    },
    topStarred,
    recentlyUpdated,
  };
}

module.exports = { buildGitHubOnlyAnalysis, buildComparisonInsights, buildRepoInsights };
