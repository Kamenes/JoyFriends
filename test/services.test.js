import test from 'node:test';
import assert from 'node:assert/strict';
import { createApiClient, createJoyServices } from '../services.js';

const apiConfig = {
  mode: 'api', apiBaseUrl: 'https://api.example.test', apiVersion: 'v1',
  requestTimeoutMs: 500, getRetryCount: 1, locale: 'en-US', appVersion: '0.9.0', currency: 'USD',
};

test('API mutations include idempotency and never retry checkout', async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return new Response(JSON.stringify({ order: { id: 'JF2', amount: 24.99, status: 'ordered' } }), {
      status: 200, headers: { 'content-type': 'application/json' },
    });
  };
  const services = createJoyServices(apiConfig, { fetchImpl });
  await services.checkout.submit({
    cart: [{ productId: 'feed', variantId: '3lb', quantity: 1 }],
    shipping: { recipient: 'Maya Chen', phone: '6175550138', address: '88 Beacon St, Boston, MA 02108' },
    paymentMethod: 'apple-pay', displayTotal: 24.99, idempotencyKey: 'checkout-test',
  });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].options.headers['Idempotency-Key'], 'checkout-test');
  const body = JSON.parse(calls[0].options.body);
  assert.equal('displayTotal' in body, false);
  assert.equal('cardNumber' in body, false);
});

test('GET requests retry a transient service failure once', async () => {
  let attempts = 0;
  const client = createApiClient(apiConfig, {
    fetchImpl: async () => {
      attempts += 1;
      return new Response(JSON.stringify(attempts === 1 ? { message: 'Try again' } : { ok: true }), {
        status: attempts === 1 ? 503 : 200,
        headers: { 'content-type': 'application/json' },
      });
    },
  });
  const result = await client.request('/health');
  assert.equal(attempts, 2);
  assert.equal(result.ok, true);
});

test('demo AI Friends sends the selected profile and multi-turn history to the local proxy', async () => {
  let request;
  const services = createJoyServices({
    ...apiConfig,
    mode: 'demo',
    aiFriendsEndpoint: '/api/ai-friends/chat',
  }, {
    fetchImpl: async (url, options) => {
      request = { url, options };
      return new Response(JSON.stringify({ message: 'I remember our morning conversation.' }), {
        status: 200, headers: { 'content-type': 'application/json' },
      });
    },
  });
  const result = await services.chat.reply({
    birdId: 'ruby',
    profile: { displayName: 'Ruby', userDescription: 'Careful, but always first' },
    message: 'Do you remember me?',
    recentMessages: [
      { from: 'user', text: 'Good morning' },
      { from: 'friend', text: 'Good morning from the cedar.' },
      { from: 'user', text: 'Do you remember me?' },
    ],
  });

  assert.equal(result.message, 'I remember our morning conversation.');
  assert.equal(request.url, '/api/ai-friends/chat');
  const body = JSON.parse(request.options.body);
  assert.equal(body.birdId, 'ruby');
  assert.equal(body.profile.displayName, 'Ruby');
  assert.equal(body.recentMessages.length, 3);
});
