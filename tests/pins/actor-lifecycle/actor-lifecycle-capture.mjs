import { withRecordedSound } from '../../adapters/recorded/recorded-sound.mjs';
import { selectorOfCue } from '../../adapters/recorded/cue-numbers.mjs';
// Serves actor-lifecycle.json: the order in which actors run, suspend, resume and cancel their scripts,
// recorded update by update (through adapters/lifecycle-trace.mjs) in fights with every kind of enemy,
// in timeouts and deaths, and in the opening of a street. Each update records the actor methods and
// script ticks and cancels in the order they happened, then the record of everyone in the street, in the
// order they came in, and the jump momentum, so reorganising the actor classes cannot change when anything
// happens.
import { holdButtons } from '../../adapters/buttons.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { SHIPPED_STREETS } from '../../../dist/streets/shipped-streets.js';
import { startCast, startStreet } from '../../adapters/play-stage.mjs';
import { entityRow, watchLifecycle } from '../../adapters/lifecycle-trace.mjs';
import { namesOf, othersOf } from '../../adapters/street-units.mjs';

/** Updates in a block; a mismatch is reported by block, so a change is found within this many updates. */
const BLOCK = 40;

function lcg(seed) {
  let state = seed >>> 0;

  return (limit) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

    return Math.floor((state / 2 ** 32) * limit);
  };
}

const BUTTONS = { up: 1, down: 2, left: 4, right: 8, attack: 16 };
/** What the player holds, picked at random for a few updates at a time: walking, striking, jumping, ducking. */
const HOLDS = [
  0,
  BUTTONS.right,
  BUTTONS.left,
  BUTTONS.attack,
  BUTTONS.right | BUTTONS.attack,
  BUTTONS.left | BUTTONS.attack,
  BUTTONS.up,
  BUTTONS.up | BUTTONS.right,
  BUTTONS.up | BUTTONS.attack,
  BUTTONS.down | BUTTONS.attack,
  BUTTONS.down,
];
const HOLD_UPDATES = 5;

function playerScript(seed) {
  const pick = lcg(seed * 7919 + 13);
  let held = 0;

  return (update) => {
    if (update % HOLD_UPDATES === 0) {
      held = HOLDS[pick(HOLDS.length)];
    }

    return held;
  };
}

function sha(parts) {
  const hash = createHash('sha256');

  for (const part of parts) {
    hash.update(`${part}\n`);
  }

  return hash.digest('hex').slice(0, 16);
}

/** Plays `updates` updates of a stage and records how its actors ran. */
function record(stage, { updates, seed, interventions = [] }) {
  const watch = watchLifecycle(stage);
  const nameOf = namesOf(stage.game.playfield.units);
  const held = playerScript(seed);
  const counts = {};
  const blocks = [];
  let block = [];

  withRecordedSound(stage.game);
  holdButtons(stage.game, () => currentHold);
  let currentHold = 0;

  try {
    for (let update = 0; update < updates; update++) {
      currentHold = held(update);

      for (const intervention of interventions) {
        if (intervention.at === update) {
          intervention.apply(stage);
        }
      }

      stage.update();

      const events = watch.takeEvents();

      for (const event of events) {
        const name = event
          .replace(/^script\d+\./, 'script.')
          .replace(/^(player|unit \d+)\./, '')
          .replace(/ .*/, '');

        counts[name] = (counts[name] ?? 0) + 1;
      }

      const records = stage.states.map((state) => entityRow(state, nameOf));

      block.push(
        [
          events.join(' '),
          records.join(' | '),
          selectorOfCue(stage.game.audio.playing),
          stage.game.playfield.units.unitOf(stage.player)?.jumpMomentum ?? 0,
        ].join(' // '),
      );

      if (block.length === BLOCK) {
        blocks.push(sha(block));
        block = [];
      }
    }
  } finally {
    watch.stop();
  }

  if (block.length > 0) {
    blocks.push(sha(block));
  }

  return { updates, counts: Object.fromEntries(Object.entries(counts).sort()), blocks };
}

const FIGHTERS = [
  'mafioso-from-right',
  'mafioso-from-left',
  'basket-baller',
  'granny-from-right',
  'granny-from-left',
  'gorilla',
  'bulldog',
  'karate-guy',
  'fatty',
  'scalper',
  'invisible-scalper',
  'motorcyclist',
];
const FIGHT_UPDATES = 480;
const SEEDS = [3, 8, 21];

/** Every kind of enemy alone against the player, two random sequences each. */
function fights() {
  const results = {};

  for (const name of FIGHTERS) {
    for (const seed of SEEDS) {
      const stage = startCast({
        cast: [{ preset: name, x: 150 }],
        random: lcg(seed),
      });

      results[`fight ${name} seed ${seed}`] = record(stage, { updates: FIGHT_UPDATES, seed });
    }
  }

  return results;
}

// Casts the street has room for: two that take a place each, or one of them with a wide body.
const CROWDS = {
  'bulldog, mafioso': ['bulldog', 'mafioso-from-right'],
  'gorilla, karate guy': ['gorilla', 'karate-guy'],
  'basket baller, fatty': ['basket-baller', 'fatty'],
  'fatty, gorilla': ['fatty', 'gorilla'],
  'granny, karate guy': ['granny-from-right', 'karate-guy'],
  grannies: ['granny-from-left', 'granny-from-right'],
  'bulldog, gorilla': ['bulldog', 'gorilla'],
  'bulldog, scalper': ['bulldog', 'scalper'],
  'gorilla, scalper': ['gorilla', 'scalper'],
  'granny, scalper': ['granny-from-left', 'scalper'],
};

function crowds() {
  const results = {};

  for (const [label, names] of Object.entries(CROWDS)) {
    for (const seed of SEEDS) {
      const stage = startCast({
        cast: names.map((name, index) => ({ preset: name, x: 130 + 40 * index })),
        random: lcg(seed + 100),
      });

      results[`crowd ${label} seed ${seed}`] = record(stage, { updates: FIGHT_UPDATES, seed });
    }
  }

  return results;
}

const TIMEOUT_AT = 50;
/** The first enemy loses its stamina while free, the second an update later (often while locked). */
const DEATH_AT = [30, 31];
/** A death long after the first one's. */
const LATE_DEATH_AT = 90;

/** The street's timer running out on every enemy, and enemies losing their stamina while free and while locked. */
function endings() {
  const results = {};
  const casts = [
    { names: ['bulldog', 'mafioso-from-right'] },
    { names: ['gorilla', 'karate-guy'] },
    { names: ['basket-baller', 'granny-from-left'] },
    { names: ['karate-guy', 'scalper'], deaths: [DEATH_AT[0], LATE_DEATH_AT] },
  ];

  casts.forEach(({ names, deaths = DEATH_AT }, index) => {
    assert.equal(deaths.length, names.length, 'each of a cast has its death');

    for (const seed of SEEDS) {
      const cast = names.map((name, at) => ({ preset: name, x: 130 + 30 * at }));
      const timeout = startCast({ cast, random: lcg(seed + 200) });

      results[`timeout cast ${index} seed ${seed}`] = record(timeout, {
        updates: 260,
        seed,
        interventions: [
          {
            at: TIMEOUT_AT,
            apply: (stage) => {
              // The street's timer runs out on the enemies; props (thrown objects) never time out.
              for (const entity of othersOf(stage.game)) {
                if (entity.standing.size !== 'prop') {
                  entity.timeout.passed = true;
                }
              }
            },
          },
        ],
      });

      const death = startCast({ cast, random: lcg(seed + 300) });
      // Only the enemies the cast started with lose their stamina, each while it is still in the street.
      const starting = othersOf(death.game);

      results[`death cast ${index} seed ${seed}`] = record(death, {
        updates: 260,
        seed,
        interventions: deaths.map((at, arrival) => ({
          at,
          apply: () => {
            if (starting[arrival].role !== undefined) {
              starting[arrival].health = 0;
            }
          },
        })),
      });
    }
  });

  return results;
}

const STREET_UPDATES = 900;

/** The opening of two streets and a checkpoint entry, played with the real encounter. */
function streets() {
  const results = {};

  for (const [streetNumber, checkpoint, seed] of [
    [1, 0, 4],
    [4, 0, 5],
    [6, 1, 6],
  ]) {
    const stage = startStreet({
      streets: SHIPPED_STREETS,
      streetIndex: streetNumber - 1,
      checkpoint,
      random: lcg(seed + 400),
    });

    results[`street ${streetNumber} entry ${checkpoint} seed ${seed}`] = record(stage, {
      updates: STREET_UPDATES,
      seed,
    });
  }

  return results;
}

// A bomb only ever starts to fuse and a heart to be collected (the scalper's drop): placed alone with the
// default start they would play something the game never does, so the fights with a scalper cover them.
const THROWN_AND_EFFECTS = [
  'mafioso-blade',
  'gorilla-attack',
  'granny-purse',
  'karate-hands',
  'basketball',
  'speech-bubble',
  'invisible-projectile',
];
const EFFECT_UPDATES = 300;

/** The thrown objects and effects each placed alone beside the player, which their families usually spawn. */
function effects() {
  const results = {};

  for (const name of THROWN_AND_EFFECTS) {
    for (const seed of SEEDS) {
      const stage = startCast({
        cast: [{ preset: name, x: 150 }],
        random: lcg(seed + 500),
      });

      results[`effect ${name} seed ${seed}`] = record(stage, { updates: EFFECT_UPDATES, seed });
    }
  }

  return results;
}

export function captureActorLifecycle() {
  return { ...fights(), ...crowds(), ...endings(), ...streets(), ...effects() };
}
