import assert from 'node:assert/strict';
import { actorSpawns } from '../../adapters/shipped.mjs'; // Serves entity-residue.json: entity byte-arithmetic outcomes, mapped through adapters/recorded-entity.mjs and adapters/session-probe.mjs.
import { variantAt } from '../../adapters/recorded/recorded-variants.mjs';
import { createHash } from 'node:crypto';
import { kindOfNumber, presetOfNumber } from '../../adapters/recorded/kind-numbers.mjs';
import { GameComponents } from '../../../dist/game/components.js';
import {
  recordedEntity,
  recordedPool,
  setRecorded,
} from '../../adapters/recorded/recorded-entity.mjs';
import { directionConflictOf } from '../../adapters/session-probe.mjs';

// Records the entity pool's starting state, the short action bank of every artwork
// variant, and the slot, timeout and counting rules over a fixed pseudo-random pool, so the
// byte idioms around them can be retyped without changing an outcome.
function lcg(seed) {
  let state = seed >>> 0;

  return (limit) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

    return Math.floor((state / 2 ** 32) * limit);
  };
}

function plain(value) {
  return JSON.parse(JSON.stringify(value, (key, item) => (key === 'game' ? undefined : item)));
}

function digest(parts) {
  const hash = createHash('sha256');

  for (const part of parts) {
    hash.update(`${part}\n`);
  }

  return hash.digest('hex');
}

/** The actors in the street beside the player, and those of them that came by `spawn`. */
function countsOf(entities, spawn) {
  const enemies = [...entities.enemies()];
  const matching = enemies.filter((entity) => entity.spawn === spawn).length;

  assert.equal(entities.hasAnyOf(spawn), matching > 0);

  return { active: enemies.length, matching };
}

function newGame() {
  return new GameComponents({ randomInteger: () => 0 });
}

export function captureEntityResidue() {
  const game = newGame();
  const start = plain({
    ...recordedPool(game.entities, game.cast.shared),
    items: game.entities.items.map(recordedEntity),
  });

  // Pool rules over pseudo-random pools.
  const random = lcg(371);
  const pool = newGame();
  const rules = { free: [], timeouts: [], counts: [], conflicts: [] };
  const recordedRoles = [];

  for (let round = 0; round < 20000; round++) {
    // The prescaler is always 1 to 16 when a pass starts (it resets at zero): no other start value is fed.
    pool.entities.timeoutPrescaler = [3, 1, 2, 16, 1 + random(16)][random(5)];
    // The player stands in the first slot; the draw stays so every other fed value is as it was recorded.
    random(5);

    recordedRoles.length = 0;

    for (const actor of pool.entities.items) {
      // The original treated every role with the high bit as a free slot; only 255 is ever written.
      const recorded = random(3) === 0 ? 255 : [128, 200, random(20)][random(3)];

      recordedRoles.push(recorded);
      actor.role = recorded >= 128 ? undefined : kindOfNumber(recorded);
      setRecorded(actor, 'timeout', [0, 1, 2, 255, random(256)][random(5)]);
      actor.timeout.passed = random(2) === 1;
      actor.spawn = actorSpawns[presetOfNumber(random(22))];
    }

    const found = pool.entities.highestFreeEntity();
    const free = found === undefined ? { found: false } : { found: true, slot: found.slot };

    // The original search also returned the slot's role byte; the fixture digest includes the high-bit
    // role the pool was filled with, so the adapter adds it back.
    rules.free.push(
      JSON.stringify(free.found ? { ...free, status: recordedRoles[free.slot] } : free),
    );
    // Presets are 0 to 21: the match count is only asked about a preset the game spawns.
    rules.counts.push(
      JSON.stringify([
        pool.entities.countActiveNonplayerEntities(),
        countsOf(pool.entities, actorSpawns[presetOfNumber(random(22))]),
      ]),
    );
    pool.entities.advanceEntityTimeouts();
    rules.timeouts.push(
      JSON.stringify([
        pool.entities.timeoutPrescaler,
        pool.entities.items.map((actor) => {
          const { timeout, timeoutTrigger } = recordedEntity(actor);

          return [timeout, timeoutTrigger];
        }),
      ]),
    );

    for (const controls of [random(256), random(32)]) {
      rules.conflicts.push(JSON.stringify(directionConflictOf(controls)));
    }
  }

  // Whether each artwork variant's sprite channels end in the short action bank, the one result of
  // the original channel assignment that gameplay reads. In the original channel table only the
  // full-field variant lists channels 4 to 7; the others end at a terminator or reach channels 8 to 15.
  const shortBanks = Array.from(
    { length: 10 },
    (_, variant) => variantAt(variant)?.size === 'both-places',
  );

  return {
    start,
    shortBanks,
    rules: Object.fromEntries(Object.entries(rules).map(([name, parts]) => [name, digest(parts)])),
  };
}
