import assert from 'node:assert/strict';
import { unitSpawns } from '../../adapters/shipped.mjs';
import { createHash } from 'node:crypto';
import { game as createGame } from '../../../dist/game/game.js';
import { poolRecord } from '../../adapters/unit-record.mjs';
import { opposing } from '../../../dist/streets/player-orders.js';
import { buttonsOf } from '../../adapters/buttons.mjs';

// Records the slot pool's starting state and the slot, timeout and counting rules over a fixed
// pseudo-random pool, in the game's terms.

/** The kinds and spawns the random pools are filled from, in a fixed order. */
const KINDS = [
  'player',
  'mafioso',
  'basket-baller',
  'mafioso-blade',
  'granny',
  'gorilla',
  'bulldog',
  'karate-guy',
  'gorilla-attack',
  'granny-purse',
  'karate-hands',
  'basketball',
  'fatty',
  'speech-bubble',
  'motorcyclist',
  'invisible-scalper',
  'flying-heart',
  'invisible-projectile',
  'scalper',
  'bomb',
];
const SPAWNS = [
  'player',
  'mafioso-from-right',
  'basket-baller',
  'mafioso-blade',
  'gorilla-attack',
  'granny-from-right',
  'gorilla',
  'bulldog',
  'karate-guy',
  'granny-purse',
  'karate-hands',
  'basketball',
  'mafioso-from-left',
  'granny-from-left',
  'fatty',
  'speech-bubble',
  'motorcyclist',
  'invisible-scalper',
  'flying-heart',
  'invisible-projectile',
  'scalper',
  'bomb',
];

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
function countsOf(slots, spawn) {
  const enemies = [...slots.enemies()];
  const matching = enemies.filter((entity) => entity.spawn === spawn).length;

  assert.equal(slots.hasAnyOf(spawn), matching > 0);

  return { active: enemies.length, matching };
}

function newGame() {
  return createGame({ randomInteger: () => 0 });
}

export function captureEntityResidue() {
  const game = newGame();
  const start = plain(poolRecord(game.slots, game.cast.shared));

  // Pool rules over pseudo-random pools.
  const random = lcg(371);
  const pool = newGame();
  const rules = { free: [], timeouts: [], counts: [], conflicts: [] };

  for (let round = 0; round < 20000; round++) {
    // The prescaler is always 1 to 16 when a pass starts (it resets at zero): no other start value is fed.
    pool.slots.timeoutPrescaler = [3, 1, 2, 16, 1 + random(16)][random(5)];
    // The player stands in the first slot; the draw stays so the sequence keeps its order.
    random(5);

    for (const actor of pool.slots.items) {
      // A free slot a third of the time and two thirds of the rest.
      actor.role =
        random(3) === 0 ? undefined : [undefined, undefined, KINDS[random(20)]][random(3)];
      actor.timeout.stepsLeft = [0, 1, 2, undefined, random(256)][random(5)];
      actor.timeout.passed = random(2) === 1;
      actor.spawn = unitSpawns[SPAWNS[random(22)]];
    }

    const found = pool.slots.highestFree();
    const free = found === undefined ? { found: false } : { found: true, slot: found.index };

    rules.free.push(JSON.stringify(free));
    rules.counts.push(
      JSON.stringify([
        pool.slots.countEnemies(),
        countsOf(pool.slots, unitSpawns[SPAWNS[random(22)]]),
      ]),
    );
    pool.slots.advanceTimeouts();
    rules.timeouts.push(
      JSON.stringify([
        pool.slots.timeoutPrescaler,
        pool.slots.items.map(({ timeout }) => [timeout.stepsLeft ?? null, timeout.passed]),
      ]),
    );

    for (const controls of [random(256), random(32)]) {
      rules.conflicts.push(JSON.stringify(opposing(buttonsOf(controls & 15))));
    }
  }

  return {
    start,
    rules: Object.fromEntries(Object.entries(rules).map(([name, parts]) => [name, digest(parts)])),
  };
}
