import assert from 'node:assert/strict';
import test from 'node:test';
import { GameParameters } from '../dist/parameters.js';
import { session as createSession } from '../dist/game/session.js';

const options = { rules: GameParameters.session, streetIndex: 0, onExtraLife() {} };

test('a six-digit score wraps past 999,999', () => {
  const { active } = createSession(options);

  active.score = 999_998;
  active.addPoints(1);
  assert.equal(active.score, 999_999);
  active.addPoints(1);
  assert.equal(active.score, 0);
});

test('the scores that earn a life are the fifty and hundred thousands', () => {
  const session = createSession(options);

  for (const score of [0, 49_999, 50_000, 59_999, 60_000, 99_999, 100_000, 109_999, 110_000]) {
    Object.assign(session.active, { score, lives: 1 });
    const earned = (score >= 50_000 && score < 60_000) || (score >= 100_000 && score < 110_000);

    assert.equal(session.award(0), earned, String(score));
    assert.equal(session.active.lives, earned ? 2 : 1, String(score));
  }
});

test('the time bonus pays ten times the seconds left while no life is earned', () => {
  const session = createSession(options);

  for (const seconds of [0, 1, 7, 9, 10, 45, 99, 100, 123, 300, 999]) {
    Object.assign(session.active, { score: 1_000, lives: 1 });
    assert.equal(session.awardTimeBonus(seconds), false);
    assert.equal(session.active.score, 1_000 + seconds * 10, String(seconds));
  }
});
