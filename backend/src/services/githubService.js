const axios = require("axios");

const GITHUB_BASE_URL = "https://api.github.com";
const DEFAULT_TIMEOUT = 12000;

function createGitHubClient() {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "github-developer-analyzer",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  return axios.create({
    baseURL: GITHUB_BASE_URL,
    timeout: DEFAULT_TIMEOUT,
    headers,
  });
}

async function getUserBundle(username) {
  const client = createGitHubClient();
  const safeUsername = encodeURIComponent(username);
  const [profile, repos, events] = await Promise.all([
    client.get(`/users/${safeUsername}`),
    client.get(`/users/${safeUsername}/repos`, {
      params: { per_page: 100, sort: "updated" },
    }),
    client.get(`/users/${safeUsername}/events/public`, {
      params: { per_page: 100 },
    }),
  ]);

  return {
    profile: profile.data,
    repos: repos.data,
    events: events.data,
  };
}

module.exports = { getUserBundle };
