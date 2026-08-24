import test from 'node:test';
import assert from 'node:assert/strict';
import { STATE_KEY, createDefaultState, loadPersistedState, sanitizeState } from '../state.js';

test('state sanitization allowlists values and never persists checkout PII', () => {
  const state = sanitizeState({
    activeTab: 'broken',
    profile: { recipient: 'Private Person', phone: '555', address: 'Private address' },
    cart: { feed: 999, 'nikon-z8:body': 1, 'nikkor-180-600:z-mount': 2, unknown: 4 },
    chat: [{ from: 'attacker', text: 'bad' }, { from: 'user', text: ' hello ' }],
    settings: { appearance: 'dark', arrival: false, injected: true },
    orders: [{ id: 'JF1', amount: 12.345, status: 'invalid', createdAt: 'Now' }],
  });

  assert.equal(state.activeTab, 'home');
  assert.equal('profile' in state, false);
  assert.deepEqual(state.cart, { 'feed:3lb': 20, 'nikon-z8:body': 1, 'nikkor-180-600:z-mount': 2 });
  assert.deepEqual(state.chat, [{ from: 'user', text: 'hello' }]);
  assert.equal(state.settings.arrival, false);
  assert.equal(state.settings.appearance, 'dark');
  assert.equal('injected' in state.settings, false);
  assert.deepEqual(state.orders[0], { id: 'JF1', amount: 12.35, items: 1, status: 'ordered', createdAt: 'Now' });
});

test('v9 state migrates through the v10 schema without sensitive profile data', () => {
  const oldState = { ...createDefaultState(), version: 9, activeTab: 'atlas', cart: { feed: 2 }, profile: { address: 'Do not keep' } };
  const storage = {
    getItem(key) { return key === 'joy-friends-state-v9' ? JSON.stringify(oldState) : null; },
  };
  const migrated = loadPersistedState(storage, STATE_KEY);
  assert.equal(migrated.version, 10);
  assert.equal(migrated.activeTab, 'atlas');
  assert.deepEqual(migrated.cart, { 'feed:3lb': 2 });
  assert.equal('profile' in migrated, false);
});
