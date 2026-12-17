// Serves encounter-schedules.json: drives a street scenario on artificial columns and reports its spawn schedule.
import { createHash } from 'node:crypto';
import { recordedSpawn } from './recorded/spawn-result.mjs';
import { UnitKind } from '../../dist/units/kinds.js';
import { SpawnBehavior } from '../../dist/units/action.js';
import { roleByte } from './recorded/kind-numbers.mjs';
import { spawnNumber } from './recorded/recorded-entity.mjs';
import { Game } from '../../dist/game/game.js';

export function scheduleFixture(variant, checkpoint, scenario) {
  const game = new Game({ randomInteger: () => 0 });

  game.playfield.spawner.clearSlots();
  game.session.active.streetId = variant;
  game.session.active.checkpoint = checkpoint;

  game.stage.startActiveStreet();
  let stalled = false;
  let tick = 0;
  let recordedColumn = 0;
  let allocations = 0;
  const capacity = game.slots.lowestFreeWithRoom.bind(game.slots);
  const allocate = game.playfield.spawner.spawn.bind(game.playfield.spawner);

  game.slots.lowestFreeWithRoom = () => {
    // Force short stalls even in waves whose asset mix never fills the shared pool.
    const result = scenario === 'backpressure' && tick % 37 < 3 ? undefined : capacity();

    if (result === undefined) {
      stalled = true;
    }

    return result;
  };

  game.playfield.spawner.spawn = (actor, spawn, behavior) => {
    allocations++;
    let result;

    // Both outcomes are meaningful: accepted can be true without creating an actor.
    if (scenario === 'allocation-results' && allocations % 7 <= 1) {
      result = allocations % 2 === 0 ? 'dropped' : 'retry';
    } else {
      result = allocate(actor, spawn, behavior);
    }

    return result;
  };

  function removeOpponents() {
    for (let slot = 0; slot < game.slots.items.length; slot++) {
      const actor = game.slots.items[slot];

      if (actor === game.slots.player || actor.role === undefined) {
        continue;
      }

      game.playfield.spawner.leaveRoom(actor);
      actor.role = undefined;
      actor.standing = undefined;
    }
  }

  return {
    game,
    get stalled() {
      return stalled;
    },
    get recordedColumn() {
      return recordedColumn;
    },
    advance(frame) {
      tick = frame;
      const column = Math.min(250, Math.floor(frame / 3));

      // The original held the column in a byte, so a column past 256 meant the same street column
      // again; the game keeps a plain number and no street goes past 256, so the pin gives it the
      // wrapped column and keeps the byte's other form for its digest.
      recordedColumn = column + (scenario === 'wrapped-world' ? 256 : 0);
      game.camera.worldColumn = column;

      if (frame % (scenario === 'backpressure' ? 37 : 11) === 0) {
        removeOpponents();
      }

      game.stage.advanceEncounters();
    },
  };
}

/** Hash every allocation attempt and per-update encounter state of one schedule path. */
export function scheduleDigest(level, entry, path) {
  const fixture = scheduleFixture(level, entry, path);
  const { game, advance } = fixture;
  const digest = createHash('sha256');
  let count = 0;
  // The entities the encounter brought into the pool during the update it is advanced in.
  let spawned = 0;
  // Whether the street's own player spawn is still to come: the original held this as a flag until the
  // player spawn was accepted.
  let playerPending = true;
  const allocate = game.playfield.spawner.spawn.bind(game.playfield.spawner);

  game.playfield.spawner.spawn = (actor, spawn, behavior = SpawnBehavior.Default) => {
    const result = allocate(actor, spawn, behavior);

    const { initialized, accepted } = recordedSpawn(result);

    spawned += Number(initialized);

    if (spawn.role === UnitKind.Player && accepted) {
      playerPending = false;
    }

    digest.update(
      JSON.stringify([count, [actor.index, spawnNumber(spawn), behavior], accepted, initialized]),
    );

    return result;
  };

  for (; count < 960 && !game.stage.encounter.finished; count++) {
    spawned = 0;
    advance(count);
    const encounter = game.stage.encounter;
    const actors = game.slots.items.map(({ role, health, timeout, x, y }) => [
      roleByte(role),
      health,
      // The digest was recorded with the flag as the byte the original held.
      timeout.passed ? 1 : 0,
      x,
      y,
    ]);

    digest.update(
      JSON.stringify([
        count,
        fixture.recordedColumn,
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
