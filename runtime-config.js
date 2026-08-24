/**
 * Public runtime configuration. This file may be replaced during deployment.
 * Never place API keys, payment secrets, or device credentials in browser code.
 */
export default Object.freeze({
  mode: 'demo',
  apiBaseUrl: '',
  aiFriendsEndpoint: '/api/ai-friends/chat',
  apiVersion: 'v1',
  requestTimeoutMs: 12000,
  getRetryCount: 1,
});
