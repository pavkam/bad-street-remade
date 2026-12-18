import assert from 'node:assert/strict';
import test from 'node:test';
import { broadcast, strike } from '../dist/combat/index.js';

test('combat delivers an opaque hit once, in the supplied order, without reading unit state', () => {
  const hit = new Proxy(
    {},
    {
      get() {
        assert.fail('Only units interpret the hit');
      },
    },
  );
  const received = [];
  const attacker = {
    canStrike: (target) => target !== ally,
    reaches: (target, offered) => offered === hit && target !== distant,
  };
  const ally = {};
  const guarded = { acceptsHit: () => false };
  const distant = { acceptsHit: () => true };
  const target = {
    acceptsHit: (offered) => offered === hit,
    receiveHit: (from, offered) => received.push([from, offered]),
  };
  const skipped = [attacker, ally, guarded, distant];

  assert.equal(strike(attacker, hit, skipped), undefined);
  assert.equal(strike(attacker, hit, [...skipped, target, target]), target);
  assert.equal(received.length, 1);
  assert.equal(received[0][0], attacker);
  assert.equal(received[0][1], hit);
});

test('a broadcast reaches only other listeners and preserves their order', () => {
  const heard = [];
  const listener = (name) => ({
    hearsSignals: true,
    receiveSignal: (from, signal) => heard.push([name, from, signal]),
  });
  const sender = listener('sender');

  broadcast(sender, 'alarm', [
    listener('first'),
    sender,
    { hearsSignals: false },
    listener('last'),
  ]);
  assert.deepEqual(heard, [
    ['first', sender, 'alarm'],
    ['last', sender, 'alarm'],
  ]);
});
