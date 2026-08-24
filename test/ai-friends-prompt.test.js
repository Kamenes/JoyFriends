import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAICompanionPrompt, createAICompanionMessages, resolveFriendProfile } from '../ai-friends-prompt.mjs';

test('the companion prompt follows the selected Bird Friend profile', () => {
  const jojo = resolveFriendProfile('pearl', { displayName: 'JOJO' });
  const ruby = resolveFriendProfile('ruby');
  assert.equal(jojo.species, 'Lutino Cockatiel');
  assert.equal(ruby.species, 'Northern Cardinal');
  assert.match(buildAICompanionPrompt(jojo), /You are JOJO/);
  assert.match(buildAICompanionPrompt(jojo), /companion bird, not a wild North American migrant/);
  assert.match(buildAICompanionPrompt(ruby), /Northern Cardinal/);
  assert.doesNotMatch(buildAICompanionPrompt(ruby), /You are JOJO/);
});

test('the companion request keeps multi-turn history and the latest query once', () => {
  const result = createAICompanionMessages({
    birdId: 'sunny',
    profile: { displayName: 'Sunny', userDescription: 'A cheerful morning singer' },
    recentMessages: [
      { from: 'user', text: 'Where did you travel?' },
      { from: 'friend', text: 'I may have followed the thistles north.' },
      { from: 'user', text: '那你最喜欢吃什么？' },
    ],
    message: '那你最喜欢吃什么？',
  });
  assert.equal(result.messages[0].role, 'system');
  assert.match(result.messages[0].content, /Answer in the language of the user’s latest message/);
  assert.deepEqual(result.messages.slice(1).map(({ role }) => role), ['user', 'assistant', 'user']);
  assert.equal(result.messages.filter(({ content }) => content === '那你最喜欢吃什么？').length, 1);
});

