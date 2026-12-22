import assert from 'node:assert/strict';
import test from 'node:test';
import { GameParameters } from '../../dist/parameters.js';
import { startCast, startStreet } from '../adapters/play-stage.mjs';

const KIND = 'businessman';
const PHONE = 'brick-phone';
const FULL = GameParameters.player.maxHealth;

/** Every chance comes up: he throws whenever he may. */
const always = (limit) => limit - 1;

// The streets he plays on differ in how close their enemies come; his swing keeps its own distance.
for (const [street, streetIndex] of [
  ['Street One', 0],
  ['Bank Row', 10],
  ['the Plaza', 13],
]) {
  test(`on ${street} his briefcase lands`, () => {
    const stage = startCast({ streetIndex, cast: [{ preset: KIND, x: 300 }] });

    assert.notEqual(
      stage.until(() => stage.player.health < FULL),
      null,
    );
    assert.equal(stage.player.health, FULL - 2);
  });
}

test('the businessman walks up to the player and brings the briefcase down on him', () => {
  // No chance comes up, so the phone stays at his ear.
  const stage = startCast({ cast: [{ preset: KIND, x: 300 }] });
  const from = stage.first(KIND).x;

  stage.update(50);
  assert.ok(stage.first(KIND).x < from, 'he closes in');
  assert.equal(stage.present(PHONE), false);

  assert.notEqual(
    stage.until(() => stage.player.health < FULL),
    null,
    'the briefcase lands',
  );
  assert.equal(stage.player.health, FULL - 2, 'a briefcase costs two');
  assert.equal(stage.present(PHONE), false, 'up close he never throws');

  // He backs away to line up the next swing.
  const struckFrom = stage.first(KIND).x;

  stage.update(40);
  assert.ok(stage.first(KIND).x > struckFrom, 'he steps back after the swing');
});

test('from afar he throws his phone, which costs one and is gone', () => {
  const stage = startCast({ cast: [{ preset: KIND, x: 300 }], random: always });

  assert.notEqual(
    stage.until(() => stage.present(PHONE)),
    null,
    'the phone is in the air',
  );
  assert.equal(stage.player.health, FULL, 'nothing has landed yet');
  assert.ok(stage.first(KIND).x - stage.player.x > 110, 'he threw from out of reach');
  assert.ok(stage.first(KIND).x - stage.player.x < 220, 'and from where he can be seen');

  assert.notEqual(
    stage.until(() => stage.player.health < FULL),
    null,
    'the phone lands',
  );
  assert.equal(stage.player.health, FULL - 1, 'a phone costs one');
  assert.notEqual(
    stage.until(() => !stage.present(PHONE), 60),
    null,
    'the phone does not stay in the street',
  );
});

test('Bank Row opens with a businessman', () => {
  const stage = startStreet({ streetIndex: 10 });

  assert.notEqual(
    stage.until(() => stage.present(KIND)),
    null,
  );
  assert.equal(stage.first(KIND).health, 4);
});
