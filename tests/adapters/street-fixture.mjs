import { recordedName } from './recorded/names.mjs';
// Serves encounter-schedules.json: drives a street scenario on artificial columns and reports its spawn schedule.
import { createHash } from 'node:crypto';
import { UnitKind } from './recorded/kinds.mjs';
import { SpawnBehavior } from '../../dist/units/action.js';
import { spawnName } from './unit-record.mjs';
import { game as createGame } from '../../dist/game/game.js';
import { PLACES } from '../../dist/geometry.js';
import { emptyStreet, othersOf, statesOf } from './street-units.mjs';

export function scheduleFixture(variant, checkpoint, scenario) {
  const game = createGame({ randomInteger: () => 0 });

  emptyStreet(game);
  game.session.active.streetIndex = variant - 1;
  game.session.active.checkpoint = checkpoint;

  game.loadStreet();
  let stalled = false;
  let tick = 0;
  let allocations = 0;
  const { playfield } = game;
  const { units } = playfield;
  const enter = playfield.enter.bind(playfield);
  const allocate = playfield.spawn.bind(playfield);

  // What the street's script asks: a unit waits while the street is full or its room is all in use.
  playfield.enter = (spawn, behavior) => {
    // Force short stalls even in waves whose mix of sizes never fills the street.
    const forced = scenario === 'backpressure' && tick % 37 < 3;

    if (forced || units.countPlaced() >= PLACES.length || !units.hasPlaceFor(spawn.role)) {
      stalled = true;
    }

    return forced ? 'retry' : enter(spawn, behavior);
  };

  playfield.spawn = (spawn, behavior) => {
    allocations++;
    let result;

    // Both outcomes are meaningful: accepted can be true without creating an actor.
    if (scenario === 'allocation-results' && allocations % 7 <= 1) {
      result = allocations % 2 === 0 ? 'dropped' : 'retry';
    } else {
      result = allocate(spawn, behavior);
    }

    return result;
  };

  function removeOpponents() {
    for (const actor of othersOf(game)) {
      units.leave(actor);
    }
  }

  return {
    game,
    get stalled() {
      return stalled;
    },
    advance(frame) {
      tick = frame;
      const column = Math.min(250, Math.floor(frame / 3));

      game.playfield.camera.worldColumn = column;

      if (frame % (scenario === 'backpressure' ? 37 : 11) === 0) {
        removeOpponents();
      }

      units.advanceTimeouts();
      game.playfield.encounter.advance();
    },
  };
}

/** Hash every allocation attempt and per-update encounter state of one schedule path. */
export function scheduleDigest(level, entry, path) {
  const fixture = scheduleFixture(level, entry, path);
  const { game, advance } = fixture;
  const digest = createHash('sha256');
  let count = 0;
  // The units the encounter brought into the street during the update it is advanced in.
  let spawned = 0;
  // Whether the street's own player spawn is still to come: until a player spawn is accepted.
  let playerPending = true;
  const allocate = game.playfield.spawn.bind(game.playfield);

  game.playfield.spawn = (spawn, behavior = SpawnBehavior.Default) => {
    const result = allocate(spawn, behavior);

    spawned += Number(result === 'spawned');

    if (spawn.role === UnitKind.Player && result !== 'retry') {
      playerPending = false;
    }

    digest.update(JSON.stringify([count, [spawnName(spawn), behavior], result]));

    return result;
  };

  for (; count < 960 && !game.playfield.encounter.state.finished; count++) {
    spawned = 0;
    advance(count);
    const encounter = game.playfield.encounter.state;
    // Everyone in the street, in the order they came in.
    const actors = statesOf(game).map(({ role, health, timeout, x, y }) => [
      recordedName(role),
      health,
      timeout.passed,
      x,
      y,
    ]);

    digest.update(
      JSON.stringify([
        count,
        game.playfield.camera.worldColumn,
        spawned,
        game.session.active.checkpoint,
        encounter.scrollGate,
        playerPending,
        encounter.unavailableSpawn,
        encounter.finished,
        actors,
      ]),
    );
  }

  return { count, digest: digest.digest('hex') };
}

/** Each restart point under each pattern of admission to the street. */
export function* schedulePaths() {
  for (const [level, entries] of [
    [1, 2],
    [2, 2],
    [3, 3],
    [4, 3],
    [5, 3],
    [6, 2],
    [7, 2],
    [8, 3],
    [9, 3],
    [10, 3],
  ]) {
    for (let entry = 0; entry < entries; entry++) {
      for (const path of ['ordinary', 'backpressure', 'allocation-results']) {
        yield { level, entry, path };
      }
    }
  }
}

/** Record the schedules with the same keys the replay tests use. */
export function captureSchedules() {
  const schedules = {};

  for (const { level, entry, path } of schedulePaths()) {
    schedules[level] ??= {};
    schedules[level][`${entry}-${path}`] = scheduleDigest(level, entry, path);
  }

  return schedules;
}
