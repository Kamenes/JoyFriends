/**
 * Public runtime configuration for the classic/offline application bundle.
 * Deployment may replace these values, but must never add credentials or secrets.
 */
globalThis.__JOY_FRIENDS_CONFIG__ = Object.freeze({
  mode: 'demo',
  apiBaseUrl: '',
  aiFriendsEndpoint: '/api/ai-friends/chat',
  apiVersion: 'v1',
  requestTimeoutMs: 12000,
  getRetryCount: 1,
});
