import assert from 'node:assert/strict';
import test from 'node:test';
import { PREFILL_COLUMNS } from '../dist/geometry.js';
import { game as createGame } from '../dist/game/game.js';
import { LONG_STREETS } from '../dist/streets/long-streets.js';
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

/** What stands once at the end of a street and is not doubled: the sign, and on two streets the posters behind it. */
const END_COLUMNS = 20;
const long = LONG_STREETS.flatMap((street, index) =>
  street === SHIPPED_STREETS[index] ? [] : [[index, street, SHIPPED_STREETS[index]]],
);

test('the long streets stand in the shipped streets’ places and are played on the same route', () => {
  assert.equal(LONG_STREETS.length, SHIPPED_STREETS.length);
  assert.ok(long.length > 0);
  assert.deepEqual(createGame({ streets: LONG_STREETS }).streetOrder, SHIPPED_ROUTE);
});

/** The bigger blows, on Up, and the frontal ones, on Forward. The fifth pair of the classic keeps the piledriver forward. */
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

  for (const street of LONG_STREETS) {
    assert.equal(name(street.attacks.back), 'spinKick');
    assert.ok(BIG.includes(name(street.attacks.up)), name(street.attacks.up));
    assert.ok(FRONTAL.includes(name(street.attacks.forward)), name(street.attacks.forward));
  }
});

test('no street hands out the pair of the street before it, and every blow is used on the route', () => {
  const name = (move) => Object.entries(playerMoves).find(([, made]) => made === move)?.[0];
  const pairs = SHIPPED_ROUTE.map((index) => LONG_STREETS[index].attacks);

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

/** How many of each kind a street's script asks for, read from its source. */
test('the Bruiser is first met on Bank Row, the sixth stop, and every kind is met on the route', () => {
  const casts = SHIPPED_ROUTE.map((index) => LONG_STREETS[index].units.map((unit) => unit.name));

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

for (const [index, street, classic] of long) {
  test(`long street ${index + 1} is its classic at twice the length, at the same reach`, () => {
    // The walk is doubled; the end of the street stands once.
    assert.ok(street.columns >= 2 * classic.columns - END_COLUMNS, 'twice as long');
    assert.ok(street.timeLimitSeconds >= 2 * classic.timeLimitSeconds, 'with twice the time');
    assert.equal(street.enemyReach, classic.enemyReach);
    assert.equal(street.checkpoints.length, 3, 'three stretches');
    assert.equal(street.keepsRestartPointsToItself, true);
  });

  test(`long street ${index + 1} restarts where the camera stood for each guard`, () => {
    const guards = street.marks.filter(({ id }) => id.endsWith('-guard'));

    assert.equal(guards.length, 2);
    assert.deepEqual(
      street.checkpoints.slice(1).map(({ at }) => street.columnAt(at)),
      guards.map(({ percent }) => street.columnAt(percent) - PREFILL_COLUMNS),
    );
  });
}
