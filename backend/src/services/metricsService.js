function toIso(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.valueOf()) ? null : d.toISOString();
}

function extractMetrics(profile, repos, events) {
  const totalRepos = repos.length;
  const repoStars = repos.reduce((acc, repo) => acc + (repo.stargazers_count || 0), 0);
  const totalForks = repos.reduce((acc, repo) => acc + (repo.forks_count || 0), 0);
  const languageMap = repos.reduce((acc, repo) => {
    const lang = repo.language || "Unknown";
    acc[lang] = (acc[lang] || 0) + 1;
    return acc;
  }, {});

  const languageDistribution = Object.entries(languageMap)
    .map(([language, repositories]) => ({ language, repositories }))
    .sort((a, b) => b.repositories - a.repositories)
    .slice(0, 12);

  const activeRepoCount = repos.filter((repo) => {
    if (!repo.pushed_at) return false;
    const pushed = new Date(repo.pushed_at).valueOf();
    return Date.now() - pushed <= 90 * 24 * 60 * 60 * 1000;
  }).length;

  const eventTypes = events.reduce((acc, event) => {
    acc[event.type] = (acc[event.type] || 0) + 1;
    return acc;
  }, {});

  const commitLikeEvents = (eventTypes.PushEvent || 0) + (eventTypes.PullRequestEvent || 0);

  return {
    profile: {
      login: profile.login,
      name: profile.name,
      bio: profile.bio,
      followers: profile.followers,
      following: profile.following,
      publicRepos: profile.public_repos,
      avatarUrl: profile.avatar_url,
      htmlUrl: profile.html_url,
      location: profile.location,
      company: profile.company,
      blog: profile.blog,
      createdAt: toIso(profile.created_at),
      updatedAt: toIso(profile.updated_at),
    },
    metrics: {
      totalRepos,
      repoStars,
      totalForks,
      activeRepoCount,
      activityEventCount: events.length,
      commitLikeEvents,
      topLanguages: languageDistribution,
      eventTypes,
    },
    recentActivity: events.slice(0, 20).map((event) => ({
      id: event.id,
      type: event.type,
      repo: event.repo?.name || "unknown",
      createdAt: toIso(event.created_at),
    })),
    sampledRepos: repos.slice(0, 25).map((repo) => ({
      name: repo.name,
      language: repo.language || "Unknown",
      stars: repo.stargazers_count || 0,
      forks: repo.forks_count || 0,
      watchers: repo.watchers_count || 0,
      openIssues: repo.open_issues_count || 0,
      updatedAt: toIso(repo.updated_at),
      pushedAt: toIso(repo.pushed_at),
      archived: Boolean(repo.archived),
      private: Boolean(repo.private),
      htmlUrl: repo.html_url,
    })),
  };
}

module.exports = { extractMetrics };
