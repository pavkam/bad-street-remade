import assert from 'node:assert/strict';
import test from 'node:test';
import { game } from '../dist/game/game.js';
import { GameParameters } from '../dist/parameters.js';
import { session } from '../dist/game/session.js';

const rules = GameParameters.session;
const options = { rules, streetIndex: 0, onExtraLife() {} };

test('session validates its mode, starting street, callback and score rules', () => {
  assert.throws(() => session(null), TypeError);
  assert.throws(() => session({ ...options, streetIndex: -1 }), RangeError);
  assert.throws(() => session({ ...options, onExtraLife: null }), TypeError);
  assert.throws(() => session({ ...options, demo: null }), TypeError);

  for (const change of [
    { startingLives: -1 },
    { startingLives: 0 },
    { maxLives: rules.startingLives - 1 },
    { extraLifePoints: -1 },
    { extraLifeBands: [{ first: 500, last: 499 }] },
  ]) {
    assert.throws(() => session({ ...options, rules: { ...rules, ...change } }), RangeError);
  }
});

test('detached session and player methods keep their owner', () => {
  let lives = 0;
  const current = session({ ...options, onExtraLife: () => lives++ });
  const { active, award, takeLife } = current;
  const { addPoints } = active;

  assert.equal(Object.getPrototypeOf(current), Object.prototype);
  assert.equal(Object.getPrototypeOf(active), Object.prototype);
  addPoints(10);
  assert.equal(takeLife(), false);
  assert.equal(award(49_990), true);
  assert.equal(lives, 1);
  assert.equal(active.score, 50_000);
  assert.equal(active.lives, rules.maxLives);
  assert.equal(award(1), false);
  assert.equal(lives, 1);
});

test('rejected updates leave the clock, street, lives and score untouched', () => {
  const current = session(options);
  const { active, startClock, award, awardTimeBonus, moveOnTo, takeLife } = current;

  startClock(30);
  assert.throws(() => startClock(-1), RangeError);
  assert.throws(() => moveOnTo(-1), RangeError);
  assert.throws(() => award(0.5), RangeError);
  assert.throws(() => awardTimeBonus(NaN), RangeError);
  assert.equal(current.secondsRemaining, 30);
  assert.equal(active.streetIndex, 0);
  assert.equal(active.stageNumber, 1);
  assert.equal(active.score, 0);
  assert.equal(active.lives, rules.startingLives);

  while (!takeLife()) {
    // Lose every life.
  }

  assert.throws(takeLife, /eliminated/);
  assert.equal(active.lives, 0);
});

test('every demo has its own time limit', () => {
  const { newDemo } = game();
  const first = newDemo();

  assert.equal(first.advanceDemo(24_000), false);

  const second = newDemo();

  assert.equal(second.advanceDemo(24_999), false);
  assert.equal(second.advanceDemo(1), true);
  assert.equal(second.advanceDemo(1), false);
});

test('stage and clear timers keep fractional elapsed time and advance only at their rule boundaries', () => {
  const current = session(options);
  const { active } = current;

  current.startClock(3);
  assert.equal(current.updateClock(), false);
  assert.equal(current.secondsRemaining, 2);
  current.advanceClock(700.5);
  current.advanceClock(242.5);
  assert.equal(current.updateClock(), false);
  assert.equal(current.secondsRemaining, 2);
  current.advanceClock(1);
  assert.equal(current.updateClock(), false);
  assert.equal(current.secondsRemaining, 1);

  active.startClearing();
  assert.equal(active.advanceClearing(1000), false);
  assert.equal(active.advanceClearing(389), false);
  assert.equal(active.advanceClearing(1), true);

  for (const advance of [current.advanceClock, current.advanceDemo, active.advanceClearing]) {
    assert.throws(() => advance(-1), RangeError);
    assert.throws(() => advance(NaN), RangeError);
    assert.throws(() => advance('1'), TypeError);
  }
});
