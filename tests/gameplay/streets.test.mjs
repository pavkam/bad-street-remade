import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { PREFILL_COLUMNS } from '../../dist/geometry.js';
import { startStreet } from '../adapters/play-stage.mjs';
import { encounter } from '../../dist/playfield/encounter.js';
import { LONG_STREETS } from '../../dist/streets/long-streets.js';
import { SHIPPED_STREETS } from '../../dist/streets/shipped-streets.js';
import { unitSpawns } from '../adapters/shipped.mjs';

const routes = JSON.parse(readFileSync(new URL('./streets.json', import.meta.url), 'utf8'));

test('every shipped street and restart has an itinerary', () => {
  assert.deepEqual(
    routes.map((route) => route.length),
    SHIPPED_STREETS.map((street) => street.checkpoints.length),
  );
});

/** The long streets' itineraries, by the place each takes in the list. */
const longRoutes = JSON.parse(
  readFileSync(new URL('./long-streets.json', import.meta.url), 'utf8'),
);

test('every long street and restart has an itinerary', () => {
  assert.deepEqual(
    Object.entries(longRoutes).map(([index, route]) => [Number(index), route.length]),
    LONG_STREETS.flatMap((street, index) =>
      street === SHIPPED_STREETS[index] ? [] : [[index, street.checkpoints.length]],
    ),
  );
});

const itineraries = [
  ...routes.map((route, streetIndex) => ['street', SHIPPED_STREETS, streetIndex, route]),
  ...Object.entries(longRoutes).map(([index, route]) => [
    'long street',
    LONG_STREETS,
    Number(index),
    route,
  ]),
];

for (const [label, streets, streetIndex, route] of itineraries) {
  const street = streets[streetIndex];

  for (const [checkpoint, { start, seconds, gate }] of route.entries()) {
    test(`${label} ${streetIndex + 1} from checkpoint ${checkpoint} opens, plays the remaining waves and stops at its gate`, () => {
      const { game } = startStreet({ streets, streetIndex, checkpoint });
      const field = game.playfield;

      field.open();
      assert.equal(field.camera.worldColumn, start, 'restart view');
      assert.equal(street.secondsFrom(checkpoint), seconds, 'time left');
      field.camera.worldColumn = gate - 1;
      field.holdAtStreetEnd();
      assert.equal(field.scrolling, true, 'approach to gate');
      field.camera.advance();
      field.holdAtStreetEnd();
      assert.equal(field.encounter.state.scrollGate, 'background-held', 'gate');
      const expected = route.slice(checkpoint).flatMap((stretch) => stretch.waves);

      assert.deepEqual(play(street, checkpoint, start), expected);
    });
  }
}

test('the first street needs the gate, the finished script and the last opponent gone', () => {
  const { game } = startStreet({ streetIndex: 0, checkpoint: 1 });
  const field = game.playfield;
  const { camera, encounter, units } = field;
  const { gate } = routes[0][1];

  field.open();
  camera.worldColumn = gate;
  field.holdAtStreetEnd();
  assert.equal(field.cleared, false, 'the last wave is still due');

  // Defeat each wave at the gate and keep the last opponent in sight.
  for (let turn = 0; turn < 10 && !encounter.state.finished; turn++) {
    for (const { state } of units.enemies()) {
      units.leave(state);
    }

    encounter.advance();
  }

  assert.equal(encounter.state.finished, true);
  assert.deepEqual(
    [...units.enemies()].map(({ state }) => state.role),
    ['thug'],
  );
  assert.equal(field.cleared, false, 'the last Thug is still present');
  const [last] = units.enemies();

  units.leave(last.state);
  assert.equal(field.cleared, true);
});

const names = new Map(Object.entries(unitSpawns).map(([name, spawn]) => [spawn, name]));

// Keep each obstacle in place for one update. This distinguishes a blocked wait from a
// repeating wave, and makes both the first wave and its reinforcement observable.
function play(street, checkpoint, start) {
  const events = [];
  const waves = [];
  let column = start + PREFILL_COLUMNS;
  const opponents = new Set();
  let waiting;
  let gate = 'scrolling';

  function note(event) {
    if (gate !== run.state.scrollGate) {
      gate = run.state.scrollGate;
      events.push(gate);
    }

    events.push(event);
  }

  function finishWave() {
    waves.push(events.join(', '));
    events.length = 0;
  }

  const run = encounter(
    {
      spawns: unitSpawns,
      enter(spawn, behavior = 'default') {
        const name = names.get(spawn);

        assert.ok(name);
        opponents.add(spawn);
        note(behavior === 'default' ? name : `${name} ${behavior}`);

        return 'spawned';
      },
      hasAnyOf(spawn) {
        if (!opponents.delete(spawn)) {
          return false;
        }

        waiting = `clear ${names.get(spawn)}`;

        return true;
      },
      triggerEnemyTimeouts(spawn) {
        note(`retire ${spawn ? names.get(spawn) : 'all'}`);
      },
      hasPassedColumn(mark) {
        if (column > mark) {
          return true;
        }

        waiting = `pass ${mark}`;
        column = mark + 1;

        return false;
      },
      reachCheckpoint(index) {
        note(`checkpoint ${index}`);
        finishWave();
      },
    },
    street,
    checkpoint,
  );

  run.advance();
  assert.equal(run.status, 'yielded');
  assert.deepEqual(events, ['player']);
  events.length = 0;

  for (let i = 0; i < 100 && !run.state.finished; i++) {
    waiting = undefined;
    run.advance();

    if (waiting) {
      note(run.status === 'yielded' ? `repeat until ${waiting}` : waiting);
    }

    finishWave();
  }

  assert.equal(run.state.finished, true, `stalled after ${waves.at(-1)}`);
  assert.equal(run.state.scrollGate, 'scrolling');

  return waves;
}
