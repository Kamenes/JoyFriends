export class ServiceError extends Error {
  constructor(message, { code = 'SERVICE_ERROR', status = 0, retryable = false, requestId = '' } = {}) {
    super(message);
    this.name = 'ServiceError';
    this.code = code;
    this.status = status;
    this.retryable = retryable;
    this.requestId = requestId;
  }
}

const sleep = (ms, signal) => new Promise((resolve, reject) => {
  const timer = setTimeout(resolve, ms);
  const abort = () => {
    clearTimeout(timer);
    reject(new DOMException('The request was canceled', 'AbortError'));
  };
  if (signal?.aborted) abort();
  else signal?.addEventListener('abort', abort, { once: true });
});

const requireObject = (value, message) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ServiceError(message, { code: 'INVALID_RESPONSE' });
  }
  return value;
};

export function createIdempotencyKey(prefix = 'jf') {
  const random = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `${prefix}-${random}`;
}

export function userFacingError(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.name === 'AbortError') return 'The request was canceled.';
  if (error?.code === 'TIMEOUT') return 'The connection took too long. Check your connection and try again.';
  if (error?.code === 'OFFLINE') return 'You appear to be offline. Reconnect and try again.';
  if (error?.status === 401) return 'Your session expired. Please sign in again.';
  if (error?.status === 429) return 'Too many requests. Wait a moment and try again.';
  if (error instanceof ServiceError && error.message) return error.message;
  return fallback;
}

export function createApiClient(config, { fetchImpl = globalThis.fetch } = {}) {
  if (typeof fetchImpl !== 'function') throw new Error('A fetch implementation is required');
  const apiRoot = `${config.apiBaseUrl}/${config.apiVersion}`.replace(/([^:]\/)\/+/, '$1');

  async function request(path, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const attempts = method === 'GET' ? config.getRetryCount + 1 : 1;
    let lastError;

    for (let attempt = 0; attempt < attempts; attempt += 1) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort('timeout'), config.requestTimeoutMs);
      const abort = () => controller.abort(options.signal?.reason || 'canceled');
      options.signal?.addEventListener('abort', abort, { once: true });
      try {
        const response = await fetchImpl(`${apiRoot}${path}`, {
          method,
          credentials: 'include',
          headers: {
            Accept: 'application/json',
            'Accept-Language': config.locale,
            'Content-Type': 'application/json',
            'X-Joy-App-Version': config.appVersion,
            'X-Requested-With': 'JoyFriends',
            ...(options.idempotencyKey ? { 'Idempotency-Key': options.idempotencyKey } : {}),
          },
          body: options.body === undefined ? undefined : JSON.stringify(options.body),
          signal: controller.signal,
        });
        const contentType = response.headers.get('content-type') || '';
        const payload = contentType.includes('application/json') ? await response.json() : null;
        if (!response.ok) {
          const requestId = response.headers.get('x-request-id') || '';
          const retryable = [502, 503, 504].includes(response.status);
          throw new ServiceError(payload?.message || 'The service could not complete this request.', {
            code: payload?.code || 'HTTP_ERROR', status: response.status, retryable, requestId,
          });
        }
        return requireObject(payload, 'The service returned an invalid response.');
      } catch (error) {
        const timedOut = controller.signal.aborted && !options.signal?.aborted;
        if (timedOut) lastError = new ServiceError('The connection took too long. Check your connection and try again.', { code: 'TIMEOUT', retryable: true });
        else if (options.signal?.aborted) throw new DOMException('The request was canceled', 'AbortError');
        else if (error instanceof ServiceError) lastError = error;
        else lastError = new ServiceError('Unable to reach Joy Friends. Check your connection and try again.', { code: 'OFFLINE', retryable: true });
        if (attempt + 1 >= attempts || !lastError.retryable) throw lastError;
        await sleep(250 * (attempt + 1), options.signal);
      } finally {
        clearTimeout(timeout);
        options.signal?.removeEventListener('abort', abort);
      }
    }
    throw lastError;
  }

  return { request };
}

function createAICompanionClient(config, { fetchImpl = globalThis.fetch } = {}) {
  if (typeof fetchImpl !== 'function') throw new Error('A fetch implementation is required');

  async function reply(body, { signal } = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort('timeout'), Math.max(30000, config.requestTimeoutMs));
    const abort = () => controller.abort(signal?.reason || 'canceled');
    signal?.addEventListener('abort', abort, { once: true });
    try {
      const response = await fetchImpl(config.aiFriendsEndpoint, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-Joy-App-Version': config.appVersion,
          'X-Requested-With': 'JoyFriends',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      const contentType = response.headers.get('content-type') || '';
      const payload = contentType.includes('application/json') ? await response.json() : null;
      if (!response.ok) {
        throw new ServiceError(payload?.message || 'AI Friends could not reply right now.', {
          code: payload?.code || 'AI_FRIENDS_ERROR', status: response.status,
          retryable: [429, 502, 503, 504].includes(response.status),
          requestId: response.headers.get('x-request-id') || '',
        });
      }
      if (typeof payload?.message !== 'string' || !payload.message.trim()) {
        throw new ServiceError('AI Friends returned an empty message.', { code: 'INVALID_RESPONSE' });
      }
      return { message: payload.message.trim().slice(0, 2400) };
    } catch (error) {
      const timedOut = controller.signal.aborted && !signal?.aborted;
      if (timedOut) throw new ServiceError('AI Friends took too long to reply. Please try again.', { code: 'TIMEOUT', retryable: true });
      if (signal?.aborted) throw new DOMException('The request was canceled', 'AbortError');
      if (error instanceof ServiceError) throw error;
      throw new ServiceError('Unable to reach AI Friends. Open the demo with the local server and try again.', { code: 'OFFLINE', retryable: true });
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener('abort', abort);
    }
  }

  return { reply };
}

export function createJoyServices(config, dependencies = {}) {
  const api = config.mode === 'api' ? createApiClient(config, dependencies) : null;
  const aiCompanion = createAICompanionClient(config, dependencies);
  const now = dependencies.now || (() => new Date());
  const use = (demoCall, apiCall) => config.mode === 'demo' ? demoCall() : apiCall();

  return Object.freeze({
    mode: config.mode,
    chat: {
      async reply({ birdId, profile, message, recentMessages }, { signal } = {}) {
        return use(async () => aiCompanion.reply({
          birdId, profile, message, recentMessages: recentMessages.slice(-20),
        }, { signal }), async () => {
          const data = await api.request('/ai-friends/chat', {
            method: 'POST', signal, body: { birdId, profile, message, recentMessages: recentMessages.slice(-20) },
          });
          if (typeof data.message !== 'string' || !data.message.trim()) throw new ServiceError('AI Friends returned an empty message.', { code: 'INVALID_RESPONSE' });
          return { message: data.message.trim().slice(0, 1200) };
        });
      },
    },
    live: {
      async open({ deviceId }, { signal } = {}) {
        return use(async () => {
          if (signal?.aborted) throw new DOMException('The request was canceled', 'AbortError');
          return { status: 'connected', streamType: 'preview', displayQuality: '1080p' };
        }, async () => {
          const data = await api.request('/live/sessions', { method: 'POST', signal, body: { deviceId } });
          if (!['hls', 'mp4', 'preview'].includes(data.streamType)) throw new ServiceError('This live stream format is not supported.', { code: 'UNSUPPORTED_STREAM' });
          return data;
        });
      },
    },
    stories: {
      async generate({ birdId, currentStory }, { signal } = {}) {
        return use(async () => {
          await sleep(680, signal);
          return { story: `${currentStory.replace(/^AI story:\s*/i, '')} New field notes suggest this familiar route has become part of the bird’s regular seasonal rhythm.` };
        }, async () => {
          const data = await api.request(`/ai-friends/${encodeURIComponent(birdId)}/travel-story`, {
            method: 'POST', signal, body: { currentStory },
          });
          if (typeof data.story !== 'string' || !data.story.trim()) throw new ServiceError('The travel story could not be generated.', { code: 'INVALID_RESPONSE' });
          return { story: data.story.trim().slice(0, 1600) };
        });
      },
    },
    birds: {
      async confirmVisitor({ visitId, decision, birdId }, { signal } = {}) {
        return use(async () => {
          await sleep(260, signal);
          return { decision, birdId };
        }, async () => api.request(`/birds/visits/${encodeURIComponent(visitId)}/confirmation`, {
          method: 'PUT', signal, body: { decision, birdId },
        }));
      },
      async updateProfile({ birdId, name, note }, { signal } = {}) {
        return use(async () => {
          await sleep(260, signal);
          return { birdId, name, note };
        }, async () => api.request(`/birds/${encodeURIComponent(birdId)}/profile`, {
          method: 'PATCH', signal, body: { name, note },
        }));
      },
    },
    preferences: {
      async update(values, { signal } = {}) {
        return use(async () => {
          await sleep(180, signal);
          return { values };
        }, async () => api.request('/preferences', { method: 'PATCH', signal, body: values }));
      },
    },
    device: {
      async update(values, { signal } = {}) {
        return use(async () => {
          await sleep(180, signal);
          return { values };
        }, async () => api.request('/device/settings', { method: 'PATCH', signal, body: values }));
      },
    },
    checkout: {
      async submit({ cart, shipping, paymentMethod, displayTotal, idempotencyKey }, { signal } = {}) {
        return use(async () => {
          await sleep(720, signal);
          return {
            order: {
              id: `JF${now().toISOString().slice(0, 10).replaceAll('-', '')}${String(now().getTime()).slice(-5)}`,
              amount: displayTotal,
              items: cart.reduce((sum, line) => sum + line.quantity, 0),
              status: 'ordered',
              createdAt: 'Now',
            },
          };
        }, async () => {
          const data = await api.request('/checkout', {
            method: 'POST', signal, idempotencyKey,
            body: { cart, shipping, paymentMethod, currency: config.currency },
          });
          if (data.redirectUrl) return { redirectUrl: data.redirectUrl };
          return { order: requireObject(data.order, 'The order confirmation was invalid.') };
        });
      },
    },
  });
}
