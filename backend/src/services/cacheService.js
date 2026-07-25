const cache = new Map();

function getCacheKey(username) {
  return String(username || "").toLowerCase();
}

function getCachedAnalysis(username) {
  const key = getCacheKey(username);
  const item = cache.get(key);
  if (!item) return null;
  if (Date.now() > item.expiresAt) {
    cache.delete(key);
    return null;
  }
  return item.value;
}

function setCachedAnalysis(username, value, ttlMs = 5 * 60 * 1000) {
  const key = getCacheKey(username);
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

module.exports = { getCachedAnalysis, setCachedAnalysis };
