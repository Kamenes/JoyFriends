import runtimeConfig from './runtime-config.js';

const MODES = new Set(['demo', 'api']);

export function resolveConfig(input = {}) {
  const mode = MODES.has(input.mode) ? input.mode : 'demo';
  const apiBaseUrl = typeof input.apiBaseUrl === 'string' ? input.apiBaseUrl.trim().replace(/\/$/, '') : '';
  if (mode === 'api' && !apiBaseUrl) throw new Error('apiBaseUrl is required when mode is "api"');

  return Object.freeze({
    mode,
    apiBaseUrl,
    aiFriendsEndpoint: typeof input.aiFriendsEndpoint === 'string' && input.aiFriendsEndpoint.trim()
      ? input.aiFriendsEndpoint.trim()
      : '/api/ai-friends/chat',
    apiVersion: typeof input.apiVersion === 'string' && input.apiVersion ? input.apiVersion : 'v1',
    requestTimeoutMs: Number.isFinite(input.requestTimeoutMs)
      ? Math.min(30000, Math.max(3000, input.requestTimeoutMs))
      : 12000,
    getRetryCount: Number.isInteger(input.getRetryCount)
      ? Math.min(2, Math.max(0, input.getRetryCount))
      : 1,
    appVersion: '0.9.0',
    locale: 'en-US',
    currency: 'USD',
  });
}

export const joyConfig = resolveConfig(runtimeConfig);
