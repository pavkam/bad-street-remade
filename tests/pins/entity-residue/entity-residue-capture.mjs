import assert from 'node:assert/strict';
import { unitSpawns } from '../../adapters/shipped.mjs';
import { createHash } from 'node:crypto';
import { game as createGame } from '../../../dist/game/game.js';
import { poolRecord } from '../../adapters/unit-record.mjs';
import { opposing } from '../../../dist/game/player-orders.js';
import { buttonsOf } from '../../adapters/buttons.mjs';
import { emptyStreet, standIn, statesOf } from '../../adapters/street-units.mjs';
import { GameParameters } from '../../../dist/parameters.js';
import { UnitKind } from '../../../dist/units/kinds.js';

// Records who is in the street of a new game and, over a fixed pseudo-random sequence of streets, the
// rules of who may still come in, of the timeouts and of the counting, in the game's terms.

/** The kinds and spawns the random streets are filled from, in a fixed order. */
const KINDS = [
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

/** The units in the street beside the player, and those of them that came by `spawn`. */
function countsOf(units, spawn) {
  const enemies = [...units.enemies()];
  const matching = enemies.filter(({ state }) => units.origins.get(state) === spawn).length;

  assert.equal(units.hasAnyOf(spawn), matching > 0);

  return { active: enemies.length, matching };
}

function newGame() {
  return createGame({ randomInteger: () => 0 });
}

export function captureEntityResidue() {
  const game = newGame();
  const start = plain(poolRecord(game.playfield.units, game.cast.shared));

  // The rules over pseudo-random streets.
  const random = lcg(371);
  const street = newGame();
  const { units } = street.playfield;
  const rules = { place: [], timeouts: [], counts: [], conflicts: [] };

  for (let round = 0; round < 20000; round++) {
    emptyStreet(street);
    // The prescaler is always 1 to 16 when a pass starts (it resets at zero): no other start value is fed.
    units.timeoutPrescaler = [3, 1, 2, 16, 1 + random(16)][random(5)];

    // The player is in the street three times out of four, each of the others that a street holds half
    // the time: a unit of any kind but the player's, which only the records are read of.
    if (random(4) !== 0) {
      standIn(street, undefined, UnitKind.Player);
    }

    for (let other = 0; other < GameParameters.street.mostOthers; other++) {
      if (random(2) === 0) {
        standIn(street, undefined, KINDS[random(KINDS.length)]);
      }
    }

    for (const state of statesOf(street)) {
      state.timeout.stepsLeft = [0, 1, 2, undefined, random(256)][random(5)];
      state.timeout.passed = random(2) === 1;
      units.origins.set(state, unitSpawns[SPAWNS[random(SPAWNS.length)]]);
    }

    // Who may still come in: the player while he is not here, another while the street is not full.
    rules.place.push(
      JSON.stringify([
        units.hasPlaceFor(UnitKind.Player),
        units.hasPlaceFor(KINDS[random(KINDS.length)]),
      ]),
    );
    rules.counts.push(
      JSON.stringify([
        units.countEnemies(),
        countsOf(units, unitSpawns[SPAWNS[random(SPAWNS.length)]]),
      ]),
    );
    units.advanceTimeouts();
    rules.timeouts.push(
      JSON.stringify([
        units.timeoutPrescaler,
        statesOf(street).map(({ role, timeout }) => [
          role === UnitKind.Player,
          timeout.stepsLeft ?? null,
          timeout.passed,
        ]),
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
