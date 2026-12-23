import assert from 'node:assert/strict';
import test from 'node:test';
import { PREFILL_COLUMNS } from '../dist/geometry.js';
import { SHIPPED_ROUTE, SHIPPED_STREETS } from '../dist/streets/shipped-streets.js';
import * as playerMoves from '../dist/units/player.js';
import { unitKinds } from './adapters/shipped.mjs';

/** The kinds a street's script brings on itself; the rest are thrown, dropped or said by these. */
const SPAWNED = [
  'thug',
  'granny',
  'bulldog',
  'shorty',
  'gorilla',
  'black-belt',
  'bruiser',
  'dribbler',
  'biker',
  'businessman',
  'pimp',
  'street-girl',
  'old-man',
  'cat',
  'cat-lady',
];

/** The bigger blows, on Up, and the frontal ones, on Forward. */
const BIG = [
  'punchCombo',
  'swingOpponent',
  'risingLowBlow',
  'overheadThrow',
  'jumpKick',
  'uppercut',
  'earClap',
];
const FRONTAL = [
  'headbutt',
  'kneeDrive',
  'turningKnee',
  'twoHandedPunch',
  'piledriver',
  'slap',
  'dustKick',
];

test('every street keeps the leg kick on Back, a big blow on Up and a frontal one on Forward', () => {
  const name = (move) => Object.entries(playerMoves).find(([, made]) => made === move)?.[0];

  for (const street of SHIPPED_STREETS) {
    assert.equal(name(street.attacks.back), 'spinKick');
    assert.ok(BIG.includes(name(street.attacks.up)), name(street.attacks.up));
    assert.ok(FRONTAL.includes(name(street.attacks.forward)), name(street.attacks.forward));
  }
});

test('no street hands out the pair of the street before it, and every blow is used on the route', () => {
  const name = (move) => Object.entries(playerMoves).find(([, made]) => made === move)?.[0];
  const pairs = SHIPPED_ROUTE.map((index) => SHIPPED_STREETS[index].attacks);

  for (let stop = 1; stop < pairs.length; stop++) {
    assert.ok(
      pairs[stop].up !== pairs[stop - 1].up || pairs[stop].forward !== pairs[stop - 1].forward,
      `stop ${stop + 1}`,
    );
  }

  assert.deepEqual(
    [...new Set(pairs.flatMap(({ up, forward }) => [name(up), name(forward)]))].sort(),
    [...BIG, ...FRONTAL].sort(),
  );
});

test('the Bruiser is first met on Bank Row, the sixth stop, and every kind is met on the route', () => {
  const casts = SHIPPED_ROUTE.map((index) => SHIPPED_STREETS[index].units.map((unit) => unit.name));

  assert.equal(
    casts.findIndex((cast) => cast.includes('bruiser')),
    5,
  );
  assert.deepEqual(
    Object.keys(unitKinds)
      .filter((kind) => SPAWNED.includes(kind))
      .filter((kind) => !casts.flat().includes(kind)),
    [],
  );
});

for (const [index, street] of SHIPPED_STREETS.entries()) {
  test(`street ${index + 1} has three stretches and restarts where the camera stood for each fight`, () => {
    const marks = street.marks.map(({ percent }) => street.columnAt(percent));
    const [opening, ...restarts] = street.checkpoints;

    assert.equal(opening.at, undefined);
    assert.equal(restarts.length, 2);
    assert.equal(street.keepsRestartPointsToItself, true);

    for (const { at } of restarts) {
      assert.ok(marks.includes(street.columnAt(at) + PREFILL_COLUMNS), String(at));
    }
  });
}
