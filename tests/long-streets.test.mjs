import assert from 'node:assert/strict';
import test from 'node:test';
import { PREFILL_COLUMNS } from '../dist/geometry.js';
import { game as createGame } from '../dist/game/game.js';
import { LONG_STREETS } from '../dist/streets/long-streets.js';
import { SHIPPED_ROUTE, SHIPPED_STREETS } from '../dist/streets/shipped-streets.js';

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

for (const [index, street, classic] of long) {
  test(`long street ${index + 1} is its classic at twice the length, with the same cast and blows`, () => {
    // The walk is doubled; the end of the street stands once.
    assert.ok(street.columns >= 2 * classic.columns - END_COLUMNS, 'twice as long');
    assert.ok(street.timeLimitSeconds >= 2 * classic.timeLimitSeconds, 'with twice the time');
    assert.deepEqual(street.attacks, classic.attacks);
    assert.equal(street.enemyReach, classic.enemyReach);
    assert.deepEqual(
      classic.units.filter((unit) => !street.units.includes(unit)),
      [],
      'nobody of the classic is missing',
    );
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
