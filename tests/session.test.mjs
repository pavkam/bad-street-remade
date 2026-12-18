import assert from 'node:assert/strict';
import test from 'node:test';
import { game } from '../dist/game/game.js';
import { GameParameters } from '../dist/parameters.js';
import { session } from '../dist/session/index.js';
import { player } from '../dist/session/player.js';
import { demoButtons } from '../dist/session/demo-player.js';

const rules = GameParameters.session;
const options = { rules, streetId: 1, players: 2, onExtraLife() {} };

test('session validates its mode, starting street, callback and score rules', () => {
  assert.throws(() => session(null), TypeError);
  assert.throws(() => session({ ...options, players: 0 }), RangeError);
  assert.throws(() => session({ ...options, streetId: -1 }), RangeError);
  assert.throws(() => session({ ...options, onExtraLife: null }), TypeError);
  assert.throws(() => session({ ...options, demo: () => new Set() }), TypeError);
  assert.throws(() => demoButtons(null), TypeError);

  for (const change of [
    { startingLives: 0 },
    { maxLives: rules.startingLives - 1 },
    { extraLifePoints: -1 },
    { extraLifeBands: [{ first: 500, last: 499 }] },
  ]) {
    assert.throws(() => session({ ...options, rules: { ...rules, ...change } }), RangeError);
  }
});

test('detached session methods follow the active turn and player methods keep their owner', () => {
  let lives = 0;
  const current = session({ ...options, onExtraLife: () => lives++ });
  const { active: first, alternate: second, award, takeLife, passTurn } = current;
  const { addPoints } = first;

  assert.equal(Object.getPrototypeOf(current), Object.prototype);
  assert.equal(Object.getPrototypeOf(first), Object.prototype);
  assert.equal(passTurn(), true);
  addPoints(10);
  assert.equal(takeLife(), false);
  assert.equal(award(50_000), true);
  assert.equal(lives, 1);
  assert.equal(first.score, 10);
  assert.equal(second.score, 50_000);
  assert.equal(second.lives, rules.maxLives);
  assert.equal(award(1), false);
  assert.equal(lives, 1);
});

test('rejected updates leave the clock, street, lives and score untouched', () => {
  const current = session(options);
  const { active, startClock, award, awardTimeBonus, moveOnTo, takeLife } = current;

  startClock(30);
  assert.throws(() => startClock(-1), RangeError);
  assert.throws(() => moveOnTo(0), RangeError);
  assert.throws(() => award(0.5), RangeError);
  assert.throws(() => awardTimeBonus(NaN), RangeError);
  assert.equal(current.secondsRemaining, 30);
  assert.equal(active.streetId, 1);
  assert.equal(active.stageNumber, 1);
  assert.equal(active.score, 0);
  assert.equal(active.lives, rules.startingLives);

  while (!current.gameOver) {
    takeLife();
  }

  assert.throws(takeLife, /eliminated/);
  assert.equal(active.lives, 0);
  assert.throws(() => player({ lives: -1, streetId: 1, stageNumber: 1 }), RangeError);
});

test('a new demo resets the time limit and resumes the unfinished gesture', () => {
  let draws = 0;
  const { newDemo } = game({ randomInteger: () => (draws++ === 0 ? 0 : 3) });
  const first = newDemo();

  assert.equal(first.timeIsUp(), false);
  assert.deepEqual(first.readButtons(), new Set(['right']));
  const second = newDemo();

  for (let poll = 0; poll < 6; poll++) {
    assert.deepEqual(second.readButtons(), new Set(['right']));
  }

  assert.equal(draws, 1);
  assert.deepEqual(second.readButtons(), new Set(['left']));

  for (let poll = 1; poll < 160; poll++) {
    assert.equal(second.timeIsUp(), false);
  }

  assert.equal(second.timeIsUp(), true);
  assert.equal(second.timeIsUp(), false);
  assert.equal(draws, 2);
});
