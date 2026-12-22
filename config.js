// Shared config, loaded by both the popup and the content-script inspector.
const TOKEN_PEEK_CONFIG = {
  API_BASE_URL: "https://token-peek.vercel.app",
  UPGRADE_URL: "https://token-peek.vercel.app/#upgrade",
  ENTITLEMENT_CACHE_MS: 24 * 60 * 60 * 1000 // re-check at most once a day
};
