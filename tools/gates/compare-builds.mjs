// Compares two builds of the game under injected impacts and signals.
//
//   node tools/gates/compare-builds.mjs <old build> <new build> [--seeds N] [--skip-spawns] [--new-unit field=N]... [--dropped-field name]...
//
// --dropped-field name: a field the new build no longer has (a value that moved into a part, a counter
// that went). It is left out of every row of both builds and named in the result, so the baseline build
// stays as it was; repeat the option for several fields.
//
// --new-unit field=N: the new build holds that entity field N times larger than the old one (a change of
// unit, such as projectedX in world units instead of pixels). Its value is divided by N before it is
// compared, so the field stays in the comparison: a position that is wrong, or not a whole multiple of N,
// still differs. Repeat the option for several fields.
//
// A build is a checkout whose `npm run build` has been run (it holds `dist/` and
// `tests/adapters/play-stage.mjs`). Both builds play the same scenarios with the same random
// numbers and the same input; after every update a hash of every field of the five entity records and
// the shared counters is compared. A refactoring of the actors is correct when no scenario differs.
//
// The scenarios: every fighter alone beside the player at two distances, crowds, the thrown objects
// and effects, and five street openings, each with a random input script (walking, striking, jumping,
// ducking) and seven random interventions: an entity loses its stamina, its timer runs out, its slot
// is freed in the middle of its script, the player dies, an entity is hit by any impact or any signal
// (lifts, knockbacks, transformations, links), with the player moved beside it half the time. Then
// every spawn preset with every behavior, killed at several updates. Exit code 1 when anything
// differs, with the first differing update and fields of the first differing scenarios.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const DEFAULT_SEEDS = 40;
const STREET_SEEDS = 6;
const REPORTED = 5;
const BUTTONS = { up: 1, down: 2, left: 4, right: 8, attack: 16 };
const HOLDS = [
  0,
  BUTTONS.right,
  BUTTONS.left,
  BUTTONS.attack,
  BUTTONS.right | BUTTONS.attack,
  BUTTONS.left | BUTTONS.attack,
  BUTTONS.up,
  BUTTONS.up | BUTTONS.right,
  BUTTONS.up | BUTTONS.left,
  BUTTONS.up | BUTTONS.attack,
  BUTTONS.down | BUTTONS.attack,
  BUTTONS.down,
  BUTTONS.attack | BUTTONS.right | BUTTONS.up,
  BUTTONS.attack | BUTTONS.left | BUTTONS.up,
  BUTTONS.down | BUTTONS.right,
];
const FIGHTERS = [
  'MafiosoFromRight',
  'MafiosoFromLeft',
  'BasketBaller',
  'GrannyFromRight',
  'GrannyFromLeft',
  'Gorilla',
  'Bulldog',
  'KarateGuy',
  'Fatty',
  'Scalper',
  'InvisibleScalper',
  'Motorcyclist',
];
const CROWDS = [
  ['Bulldog', 'MafiosoFromRight'],
  ['Gorilla', 'KarateGuy'],
  ['BasketBaller', 'Fatty'],
  ['GrannyFromRight', 'KarateGuy'],
  ['GrannyFromLeft', 'GrannyFromRight'],
  ['Bulldog', 'Gorilla'],
  ['Bulldog', 'Motorcyclist', 'Scalper'],
  ['Gorilla', 'Motorcyclist', 'Scalper'],
  ['MafiosoFromLeft', 'MafiosoFromRight'],
  ['KarateGuy', 'Fatty'],
];
const EFFECTS = [
  'MafiosoBlade',
  'GorillaAttack',
  'GrannyPurse',
  'KarateHands',
  'Basketball',
  'SpeechBubble',
  'FlyingHeart',
  'InvisibleProjectile',
  'Bomb',
];
const STREET_ENTRIES = [
  [1, 0],
  [4, 0],
  [6, 1],
  [8, 0],
  [9, 0],
];
const KILL_UPDATES = [-1, 0, 1, 4, 12, 40];
/**
 * Things only another actor launches (no street entry names them). `launch` locks what it creates in
 * the update it creates it, so a death before their first update never interrupts them; placed without
 * that lock, the old build would answer it (and stop: they have no stance pose). They start locked here too.
 */
const LAUNCHED_LOCKED = new Set(['GorillaAttack', 'KarateHands', 'Basketball', 'SpeechBubble']);
/** `Interruption.ByNothing`, called `ActionMode.Locked` in older builds. */
const LOCKED = 2;
const SPAWN_INPUTS = [
  [0, 500],
  [0, 20],
  [16, 100],
];
/** The role byte of a free slot in the original; a build that holds a free slot another way says so in its adapter. */
const UNUSED_ROLE = 0xff;
const SPAWN_UPDATES = 160;
/**
 * The streets the spawns are played on, one for each kind of street rule an actor reads: enemy reach
 * 54, 60 and 64, and 64 with the fast momentum. No street is the one before the first: a build that
 * starts its player record there (street 0) and one that starts it on the first would not be compared alike.
 */
const SPAWN_STREETS = [1, 2, 4, 6];

/** A small deterministic random source: `random(limit)` is an integer below `limit`. */
function lcg(seed) {
  let state = seed >>> 0;

  return (limit) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

    return Math.floor((state / 2 ** 32) * limit);
  };
}

/** Where a build may keep the modules of its fighters, the newest place first. */
const UNIT_FOLDERS = ['units/projectiles', 'units', 'actors', 'combat'];

/** The unit factors of the build being run (see --new-unit): field name to its factor. */
let unitFactors = new Map();

/**
 * The members of an enum object in their written order, by name: the value is a number in a build
 * from before impacts and signals had names, a name since, and the same member sits at the same place
 * in both. (A numeric enum's reverse entries, keyed by number, are left out, and so are the members
 * named in `omitted`.)
 */
function valuesByName(members, omitted = []) {
  return Object.entries(members)
    .filter(([key]) => Number.isNaN(Number(key)) && !omitted.includes(key))
    .map(([, value]) => value);
}

/**
 * How the build being run presents an entity record in the form the recordings hold: the adapter the
 * build brings (tests/adapters/recorded/recorded-entity.mjs; tests/adapters/recorded-entity.mjs before the folder), so a field that was renamed or changed its
 * representation compares as what it was. A build without one is compared as it is.
 */
let recordedForm = (entity) => entity;

/** Fields the new build no longer has (see --dropped-field): left out of every row, both builds'. */
let droppedFields = new Set();

/** How the build being run words an error in the form the recordings hold (its adapter's `recordedError`). */
let recordedError = (message) => message;

/** How the build being run numbers the cue that is playing, as the recordings do (its adapter's `recordedCue`). */
let recordedCue = (cue) => cue;

/** An error a build threw, as one line of a scenario's record. */
function thrown(error) {
  return `THROW ${recordedError(error.message).slice(0, 80)}`;
}

/** Every field of an entity record, and the picture of a pose, as one line. */
function rowOf(entity) {
  const fields = [];

  const recorded = recordedForm(entity);

  for (const [key, value] of Object.entries(recorded)) {
    if (droppedFields.has(key)) {
      continue;
    }

    // The heading of an actor that is not moving: the old build keeps it beside the rate, the new one
    // holds one signed speed and has no side at 0. Nothing reads it (docs/evidence/removed-actor-routines.md).
    if (key === 'movingLeft' && recorded.motionRate === 0) {
      continue;
    }

    if (value === undefined) {
      fields.push(`${key}=unset`);
    } else if (value !== null && typeof value === 'object') {
      if ('image' in value) {
        fields.push(`${key}=${value.image}`);
      } else if (key === 'linked') {
        fields.push(`linked=${value.index ?? value.slot}`);
      }
    } else {
      const factor = unitFactors.get(key);

      fields.push(`${key}=${String(factor === undefined ? value : value / factor)}`);
    }
  }

  return fields.join(',');
}

/** The buttons of a build from 2026-12-17 on are a Set of their names; before, its ButtonSet made one of them. */
const BUTTONS_AS_SET = { ButtonSet: { of: (...names) => new Set(names) } };

/**
 * The buttons a build reads for a held byte (up 1, down 2, left 4, right 8, attack 16): a set of their
 * names, or the byte itself in a build from before the sets.
 */
function heldButtonsOf({ ButtonSet }) {
  if (ButtonSet === undefined) {
    return (mask) => mask;
  }

  const names = ['up', 'down', 'left', 'right', 'attack'];

  return (mask) => ButtonSet.of(...names.filter((_, bit) => (mask & (1 << bit)) !== 0));
}

/**
 * The buttons a stage finds held at each poll. The game reads them from its keyboard; a build from before
 * 2026-12-17 holds them on its input object, and an older one asked a control source among the actors' services.
 */
function holdButtons({ game, services }, read) {
  if (services.controls) {
    services.controls.readHeldButtons = read;
  }

  if (game.input === undefined) {
    game.keyboard = { heldButtons: read, nextKey: () => undefined };
  } else {
    Object.defineProperty(game.input, 'heldButtons', { configurable: true, get: read });
  }
}

/**
 * Plays one update the way the game does: the game settles the pose-change marks right after it shows
 * the poses, which is the last thing a stage's update() does. A build whose frames have no
 * showSelectedPoses (which settles itself) has its own settle called here, under either of its names.
 */
function playUpdate(stage) {
  stage.update();

  const { frames } = stage.game;

  // A build without frames shows the poses and settles them in its entity pool.
  if (frames !== undefined && frames.showSelectedPoses === undefined) {
    (frames.settlePoseChanges ?? frames.settlePendingFramePhases).call(frames);
  }
}

/**
 * Sets an entity moving on every update, in the place the build keeps the countdown: the entity's
 * `motion` part, or (an older build) a field of the record under one of its two names.
 */
function motionStarter(motionRules) {
  // A build from before the rename calls the countdown a phase.
  const { Continuous } =
    motionRules.MotionFrames ?? motionRules.MotionUpdates ?? motionRules.MotionPhase;
  const field = motionRules.MotionUpdates ? 'motionUpdatesLeft' : 'motionPhase';

  return (entity) => {
    const [record, key] = entity.motion
      ? [entity.motion, 'framesLeft' in entity.motion ? 'framesLeft' : 'updatesLeft']
      : [entity, field];

    if (!(key in record)) {
      throw new Error(`The build keeps the motion countdown somewhere else than ${key}`);
    }

    record[key] = Continuous;
  };
}

/**
 * The last vertical phase a thrown piece chose, per game, for the builds whose pieces keep it in a
 * local (an older build holds it as a value shared by kind, which this does not replace).
 */
const lastHeightPhases = new WeakMap();

/**
 * Loads a module of the fighters by its file name, wherever a build keeps it: `src/actors` became
 * `src/units` on 2026-12-17, and the files moved into folders by kind of unit after that.
 */
function unitModule(root, name) {
  const places = UNIT_FOLDERS.map((folder) => resolve(root, 'dist', folder, name));
  const place = places.find((path) => existsSync(path));

  return place === undefined
    ? Promise.reject(new Error(`${root} has no ${name} among its units`))
    : import(pathToFileURL(place).href);
}

async function noteHeightPhases(root) {
  const pieces = await unitModule(root, 'projectile.js').catch(() => undefined);
  const effects = await unitModule(root, 'effect.js').catch(() => undefined);
  const { prototype } = effects?.EffectActor ?? pieces?.Projectile ?? {};
  const choose = prototype?.chooseRandomHeightPhase;

  if (choose === undefined) {
    return;
  }

  prototype.chooseRandomHeightPhase = function noted() {
    const phase = choose.call(this);

    const record = this.game.shared ?? this.game.sharedByKind;

    // An old build (rv-comb) keeps the phase elsewhere and has no record to key by.
    if (record) {
      lastHeightPhases.set(record, phase);
    }

    return phase;
  };
}

/**
 * The impacts only the player deals. No hit lands one on him, in the original either (the trace is in
 * docs/evidence/removed-actor-routines.md, "The player's answers to his own blows"), and a build from
 * after 2026-12-17 has no answer to one, so he is not given them.
 */
const DEALT_BY_PLAYER_ONLY = [
  'Light',
  'Stagger',
  'Knockback',
  'Forward',
  'Upper',
  'HeldStrike',
  'Low',
  'Transform',
];

async function load(directory) {
  const root = resolve(directory);
  const here = (path) => import(pathToFileURL(`${root}/${path}`).href);

  await noteHeightPhases(root);
  const recorded = await here('tests/adapters/recorded/recorded-entity.mjs')
    .catch(() => here('tests/adapters/recorded-entity.mjs'))
    .catch(() => undefined);
  const [spawnPresets, action, streets, stage, components, motion, buttons] = await Promise.all([
    // An older build keeps its presets in a file of their own.
    here('dist/entities/spawn-presets.js').catch(() => unitModule(root, 'kinds.js')),
    unitModule(root, 'action.js'),
    here('dist/streets/shipped-streets.js')
      .catch(() => here('dist/streets/original-streets.js'))
      .catch(() => ({})),
    here('tests/adapters/play-stage.mjs'),
    // The game's wiring moved into the page's module on 2026-12-17.
    // The game moved into a folder of its own later that day.
    here('dist/game/game.js').catch(() =>
      here('dist/game.js').then((game) =>
        game.GameComponents || game.Game ? game : here('dist/components.js'),
      ),
    ),
    unitModule(root, 'facing.js').catch(() => here('dist/entities/motion-rules.js')),
    // A build from before the buttons had a module has no set: it is handed the byte.
    here('dist/keyboard/index.js')
      .then(() => BUTTONS_AS_SET)
      .catch(() => unitModule(root, 'controls.js'))
      .catch(() => here('dist/keyboard.js'))
      .catch(() => here('dist/input/input.js'))
      .catch(() => here('dist/input/control-button.js'))
      .catch(() => ({})),
  ]);

  // Impacts and signals moved out of the actions into src/combat on 2026-12-17.
  const { Impact } = await unitModule(root, 'impact.js').catch(() => action);
  // Signals were the actors' until 2026-12-17.
  const signals = await unitModule(root, 'signal.js').catch(() => action);

  return {
    presets:
      spawnPresets.SpawnPreset ??
      (await here('tests/adapters/recorded/kind-numbers.mjs')).SpawnPreset,
    // The guard impact no hit delivers is left out where a build still has it, so the draws index the same list.
    impacts: valuesByName(Impact, ['Guard']),
    dealtByPlayerOnly: new Set(DEALT_BY_PLAYER_ONLY.map((name) => Impact[name])),
    signals: valuesByName(signals.UnitSignal ?? signals.ActorSignal),
    behaviors: Object.values(action.SpawnBehavior),
    // The shipped list moved from its own module into the game's on 2026-12-17.
    streets: streets.SHIPPED_STREETS ?? components.SHIPPED_STREETS ?? streets.ORIGINAL_STREETS,
    startCast: (options) => stageWithSlots(stage.startCast(options)),
    startStreet: (options) => stageWithSlots(stage.startStreet(options)),
    // One Game since 2026-12-17; before, GameComponents held the parts.
    newGame: (options) =>
      gameWithSlots(new (components.GameComponents ?? components.Game)(options)),
    startMotion: motionStarter(motion),
    heldButtons: heldButtonsOf(buttons),
    recordedEntity: recorded?.recordedEntity,
    recordedJumpMomentum: recorded?.recordedJumpMomentum,
    freeRecordedSlot: recorded?.freeRecordedSlot,
    recordedError: recorded?.recordedError,
    recordedCue: recorded?.recordedCue,
    triggerTimeout: recorded?.triggerTimeout,
  };
}

/** A game under the names it has now: a build from before #1389 calls the slots its entities. */
function gameWithSlots(game) {
  // The spawner and the update of the actions are parts of the playfield since 2026-12-17.
  if (game.playfield) {
    game.spawner = game.playfield.spawner;
    game.actionFrames = game.playfield;
  }

  const spawner = game.spawner ?? game.entityAssets;
  const { actionFrames } = game;

  game.slots ??= game.entities;
  spawner.clearSlots ??= spawner.resetEntityPool;
  actionFrames.createServices ??= actionFrames.createEntityActionServices;
  actionFrames.advanceAnimations ??= actionFrames.advanceEntityActionFrames;

  return game;
}

/** The same for a stage of the build's play-stage adapter. */
function stageWithSlots(stage) {
  gameWithSlots(stage.game);
  stage.slots ??= stage.entities;

  return stage;
}

/**
 * The values all actors of a kind share, wherever the build keeps them: in a record shared by kind,
 * or (an older build) as fields of the entity pool.
 */
function sharedCounters(game, build) {
  const pool = game.slots;
  // A build keeps them as plain values of the cast, or (an older one) by kind, or as pool fields.
  const shared = game.cast?.shared;
  const kinds = game.cast?.sharedByKind;

  return [
    kinds?.player?.jumpMomentum ?? build.recordedJumpMomentum?.(pool) ?? pool.jumpMomentum,
    (shared?.recovery ?? kinds?.effect.recovery ?? pool.recovery)?.ticksRemaining,
    shared || kinds
      ? (kinds?.effect.verticalPhase ?? lastHeightPhases.get(shared ?? kinds) ?? 0)
      : pool.verticalPhase,
    shared?.facingSnapshot ?? kinds?.effect.facingSnapshot ?? pool.facingSnapshot,
    shared?.armsKeepSwinging ?? kinds?.gorilla.armsKeepSwinging ?? pool.linkedCommandBypass,
    // The original's threshold a draw must reach: 200 less twice the chance in percent. A draw is at
    // most 199, so the 201 the original's table holds for "never" is the same as 200 (no chance).
    shared || kinds
      ? 200 - 2 * (shared?.throwChancePercent ?? kinds.granny.throwChancePercent)
      : Math.min(200, pool.rewardThreshold ?? 200 - 2 * pool.grannyThrowChancePercent),
  ];
}

/** Whether the build itself counts the slot as in use: it asks its own pool, not a constant of the tool. */
function slotInUse(stage, slot) {
  // A build from before the pool could say it holds a free slot as the original's role byte.
  if (typeof stage.game.slots.inUse !== 'function') {
    return stage.slots[slot].role !== UNUSED_ROLE;
  }

  for (const occupied of stage.game.slots.inUse()) {
    if ((occupied.index ?? occupied.slot) === slot) {
      return true;
    }
  }

  return false;
}

/**
 * Free a slot the way the original does, in the build's own representation: a build whose adapter
 * has `freeRecordedSlot` frees it its own way; one without holds the original's role byte as it is. The
 * run stops when the build still counts the slot as in use afterwards, so the comparison cannot
 * silently go on with an intervention that did not happen.
 */
function freeSlot(build, stage, slot) {
  const entity = stage.slots[slot];

  if (build.freeRecordedSlot) {
    build.freeRecordedSlot(entity);
  } else {
    entity.role = UNUSED_ROLE;
  }

  if (slotInUse(stage, slot)) {
    throw new Error(`Freeing slot ${String(slot)} did not free it in this build`);
  }
}

/** Seven things that happen to the entities of a run at random updates. */
function interventionsFor(build, seed, cast) {
  const random = lcg(seed * 31 + 7);
  const interventions = [];

  for (let n = 0; n < 7; n++) {
    const at = 10 + random(220);
    const kind = random(9);
    const slot = 1 + random(Math.max(1, cast));

    interventions.push({
      at,
      // What an intervention picks (the impact, the signal, the side) is drawn when it happens.
      apply(stage) {
        const entity = stage.slots[slot];
        const actor = (stage.game.units ?? stage.game.actors).get(slot);

        if (!entity || !slotInUse(stage, slot)) {
          return;
        }

        if (kind === 0) {
          entity.health = 0;
        } else if (kind === 1) {
          // A build whose adapter does not bring triggerTimeout sets the field the original had.
          if (build.triggerTimeout) {
            build.triggerTimeout(entity);
          } else {
            entity.timeoutTrigger = 1;
          }
        } else if (kind === 2) {
          freeSlot(build, stage, slot);
        } else if (kind === 3) {
          stage.slots[0].health = 0;
        } else if (kind === 5 || kind === 6) {
          const impact = build.impacts[random(build.impacts.length)];

          if (slot !== 0 || !build.dealtByPlayerOnly.has(impact)) {
            actor?.requestImpact(impact);
          }
        } else if (kind === 7) {
          actor?.requestSignal(build.signals[random(build.signals.length)]);
        } else if (kind === 8) {
          if (actor) {
            actor.requestImpact(build.impacts[random(build.impacts.length)]);
            stage.slots[0].x = entity.x + (random(2) ? 12 : -12);
          }
        } else {
          entity.x = Math.max(0, stage.slots[0].x + (random(2) ? 20 : -20));
        }
      },
    });
  }

  return interventions;
}

/** Play a stage under a random input script and report one hash per update (or the rows, when asked). */
function play(build, stage, seed, updates, interventions, keepRows) {
  const pick = lcg(seed * 7919 + 13);
  let held = 0;
  let holdFor = 3;
  const records = [];

  holdButtons(stage, () => build.heldButtons(held));

  for (let update = 0; update < updates; update++) {
    if (update % holdFor === 0) {
      held = HOLDS[pick(HOLDS.length)];
      holdFor = 2 + pick(5);
    }

    for (const intervention of interventions) {
      if (intervention.at === update) {
        intervention.apply(stage);
      }
    }

    try {
      playUpdate(stage);
    } catch (error) {
      records.push(thrown(error));
      break;
    }

    const rows = stage.slots.map(rowOf);
    const shared = [
      recordedCue(stage.game.audio.playing ?? stage.game.audio.soundSequence),
      ...sharedCounters(stage.game, build),
    ].join('#');

    records.push(
      keepRows
        ? { rows, shared }
        : createHash('sha1')
            .update(`${rows.join('|')}#${shared}`)
            .digest('hex')
            .slice(0, 10),
    );
  }

  return records;
}

/** The scenarios, as named functions of a loaded build (so that both builds get the same ones). */
function scenarios(seeds) {
  const list = [];

  for (let seed = 1; seed <= seeds; seed++) {
    const playerX = [100, 70, 140][seed % 3];
    const side = seed % 2 ? 1 : -1;

    for (const name of FIGHTERS) {
      for (const distance of [30, 60]) {
        list.push({
          id: `fight ${name} seed ${seed} distance ${distance}`,
          run: (build, keepRows) =>
            play(
              build,
              build.startCast({
                cast: [{ preset: build.presets[name], x: playerX + side * distance }],
                playerX,
                random: lcg(seed),
              }),
              seed,
              360,
              interventionsFor(build, seed, 1),
              keepRows,
            ),
        });
      }
    }

    for (const names of CROWDS) {
      list.push({
        id: `crowd ${names.join('+')} seed ${seed}`,
        run: (build, keepRows) =>
          play(
            build,
            build.startCast({
              cast: names.map((name, at) => ({
                preset: build.presets[name],
                x: playerX + 30 + 35 * at * side,
              })),
              playerX,
              random: lcg(seed + 100),
            }),
            seed,
            400,
            interventionsFor(build, seed, names.length),
            keepRows,
          ),
      });
    }

    for (const name of EFFECTS) {
      list.push({
        id: `effect ${name} seed ${seed}`,
        run: (build, keepRows) =>
          play(
            build,
            build.startCast({
              cast: [{ preset: build.presets[name], x: playerX + 40 }],
              playerX,
              random: lcg(seed + 200),
            }),
            seed,
            200,
            interventionsFor(build, seed, 1),
            keepRows,
          ),
      });
    }

    if (seed <= STREET_SEEDS) {
      for (const [streetId, checkpoint] of STREET_ENTRIES) {
        list.push({
          id: `street ${streetId} entry ${checkpoint} seed ${seed}`,
          run: (build, keepRows) =>
            play(
              build,
              build.startStreet({
                streets: build.streets,
                streetId,
                checkpoint,
                random: lcg(seed + 400),
              }),
              seed,
              700,
              interventionsFor(build, seed, 3),
              keepRows,
            ),
        });
      }
    }
  }

  return list;
}

/**
 * The argument that names an entity to the game's spawn: builds before #1063 took the slot number, later
 * ones take the record, and their pool hands out the free record to spawn into (`lowestFreeWithRoom`, earlier `lowestFreeEntityWithRoom`, `findSpawnEntity`).
 */
function slotOrRecord(game, slot) {
  const takesRecord =
    typeof game.slots.lowestFreeWithRoom === 'function' ||
    typeof game.slots.lowestFreeEntityWithRoom === 'function' ||
    typeof game.slots.findSpawnEntity === 'function';

  return takesRecord ? game.slots.items[slot] : slot;
}

/** What the spawner takes: the spawn itself, or (a build from before #1388) its name, which it looks up. */
function spawnOrName(game, spawner, name) {
  return spawner.spawns === undefined && game.cast.spawns?.[name] !== undefined
    ? game.cast.spawns[name]
    : name;
}

/** The name of one spawn scenario. */
function spawnId(preset, behavior, kill, [hold, playerX], street) {
  return `spawn ${preset} ${String(behavior)} killed at ${kill} holding ${hold} player ${playerX} on street ${street}`;
}

/** Every spawn preset with every behavior, alone, killed at several updates, under three inputs, on each kind of street. */
function spawnScenarios(oldBuild) {
  const list = [];
  const presets = Object.entries(oldBuild.presets).filter(([name]) => Number.isNaN(Number(name)));

  for (const [presetName] of presets) {
    // The player spawns into the first slot only (#1037), where this sweep's player already stands.
    if (presetName === 'Player') {
      continue;
    }

    for (const behavior of oldBuild.behaviors) {
      for (const kill of KILL_UPDATES) {
        for (const [street, [hold, playerX]] of SPAWN_STREETS.flatMap((id) =>
          SPAWN_INPUTS.map((input) => [id, input]),
        )) {
          list.push({
            id: spawnId(presetName, behavior, kill, [hold, playerX], street),
            run(build, keepRows) {
              // Older builds take the random numbers as the first argument, newer ones as the option of that name.
              const random = Object.assign(() => 0, { randomInteger: () => 0 });
              const game = build.newGame(random);

              // Builds before the spawner was named have it as entityAssets, and spawn as initializeEntityFromDescriptor.
              const spawner = game.spawner ?? game.entityAssets;

              spawner.clearSlots();
              // Builds before the street line was named still keep their height lanes in a table to fill.
              game.session.initializeEntityHeightLanes?.();

              // Builds before the sessions had a folder of their own chose the street through the session.
              if (game.session.selectStartingStage) {
                game.session.selectStartingStage(street);
              } else {
                game.session.active.streetId = street;
              }

              game.slots.items[0].x = playerX;

              try {
                const spawned = (spawner.spawn ?? spawner.initializeEntityFromDescriptor).call(
                  spawner,
                  slotOrRecord(game, 1),
                  spawnOrName(game, spawner, build.presets[presetName]),
                  behavior,
                );

                // Builds before #1063 answer with an object, later ones with a word.
                if (!(spawned.initialized ?? spawned === 'spawned')) {
                  return ['not initialized'];
                }
              } catch (error) {
                return [thrown(error)];
              }

              if (LAUNCHED_LOCKED.has(presetName)) {
                game.slots.items[1].actionMode = LOCKED;
              }

              build.startMotion(game.slots.items[1]);
              const services = game.actionFrames.createServices({
                controls: {},
                redrawLives() {},
              });

              holdButtons({ game, services }, () => build.heldButtons(hold));
              const records = [];

              for (let update = 0; update < SPAWN_UPDATES; update++) {
                if (update === kill) {
                  game.slots.items[1].health = 0;
                }

                try {
                  game.actionFrames.advanceAnimations(services);
                } catch (error) {
                  records.push(thrown(error));
                  break;
                }

                const rows = [rowOf(game.slots.items[1])];

                records.push(
                  keepRows
                    ? { rows, shared: '' }
                    : createHash('sha1').update(rows.join('|')).digest('hex').slice(0, 10),
                );
              }

              return records;
            },
          });
        }
      }
    }
  }

  return list;
}

/** The first update at which two recorded runs differ, with the fields that differ in it. */
function firstDifference(oldRecords, newRecords) {
  const length = Math.max(oldRecords.length, newRecords.length);

  for (let update = 0; update < length; update++) {
    const before = oldRecords[update];
    const after = newRecords[update];

    if (JSON.stringify(before) === JSON.stringify(after)) {
      continue;
    }

    if (typeof before === 'string' || typeof after === 'string' || !before || !after) {
      return `update ${update}: ${JSON.stringify(before)} against ${JSON.stringify(after)}`;
    }

    const changes = [];

    before.rows.forEach((row, slot) => {
      const now = new Map(after.rows[slot]?.split(',').map((field) => field.split('=')));

      for (const field of row.split(',')) {
        const [name, value] = field.split('=');

        if (now.get(name) !== value) {
          changes.push(`slot ${slot} ${name}: ${value} against ${now.get(name)}`);
        }
      }
    });

    if (before.shared !== after.shared) {
      changes.push(`shared counters: ${before.shared} against ${after.shared}`);
    }

    return `update ${update}: ${changes.slice(0, 6).join('; ')}`;
  }

  return 'no difference';
}

const [oldDirectory, newDirectory, ...options] = process.argv.slice(2);

if (!oldDirectory || !newDirectory) {
  console.error(
    'Usage: node tools/gates/compare-builds.mjs <old build> <new build> [--seeds N] [--skip-spawns] [--new-unit field=N] [--dropped-field name]',
  );
  process.exit(2);
}

const seedsAt = options.indexOf('--seeds');
const seeds = seedsAt >= 0 ? Number(options[seedsAt + 1]) : DEFAULT_SEEDS;
const newUnits = new Map(
  options.flatMap((option, at) => {
    if (option !== '--new-unit') {
      return [];
    }

    const [field, factor] = String(options[at + 1]).split('=');

    if (!field || !(Number(factor) > 0)) {
      console.error(`--new-unit needs field=N with N above zero, not ${options[at + 1]}`);
      process.exit(2);
    }

    return [[field, Number(factor)]];
  }),
);

droppedFields = new Set(
  options.flatMap((option, at) => (option === '--dropped-field' ? [String(options[at + 1])] : [])),
);
const [oldBuild, newBuild] = await Promise.all([load(oldDirectory), load(newDirectory)]);

/**
 * Hold right for a few updates in a stage with nobody to fight, and stop unless the player moves. A
 * build that ignored the buttons it is handed (a renamed method, a changed type) would otherwise
 * agree with the other on idle play and pass.
 */
function provePlayerMoves(build, label) {
  const stage = build.startCast({ cast: [], playerX: 100, random: lcg(1) });
  const before = stage.slots[0].x;

  holdButtons(stage, () => build.heldButtons(BUTTONS.right));

  for (let update = 0; update < 8; update++) {
    playUpdate(stage);
  }

  if (stage.slots[0].x === before) {
    throw new Error(`The ${label} build did not move the player with the right button held`);
  }
}

provePlayerMoves(oldBuild, 'old');
provePlayerMoves(newBuild, 'new');

/** Run a scenario on a build; the new build's unit factors apply to what it reports. */
function runOn(build, scenario, keepRows) {
  unitFactors = build === newBuild ? newUnits : new Map();
  recordedForm = build.recordedEntity ?? ((entity) => entity);
  recordedError = build.recordedError ?? ((message) => message);
  recordedCue = build.recordedCue ?? ((cue) => cue);

  return scenario.run(build, keepRows);
}

const everything = [
  ...scenarios(seeds),
  ...(options.includes('--skip-spawns') ? [] : spawnScenarios(oldBuild)),
];

/**
 * Scenarios of starts the game never makes, left out of the comparison, each class by name. The old
 * ThrownObjectActor served the bomb, the heart, the granny's purse and the invisible projectile alike;
 * each is now its own class that accepts only the one start the game gives it (the scalper's drop, the
 * granny's throw), and a death response the game never reaches was removed. Provenance, the writer
 * traces and the pin of the real plays (tests/props-play.test.mjs): the entry "The thrown objects'
 * shared death, signal and timeout" in docs/evidence/removed-actor-routines.md.
 */
const THROWN_OBJECT_STARTS = {
  Bomb: 'bomb',
  FlyingHeart: 'collectable',
  GrannyPurse: 'default',
  InvisibleProjectile: 'default',
};
/** The updates at which the forced death of the four objects in their own start differs: one while they exist. */
const FORCED_DEATH_UPDATES = {
  Bomb: [0, 1, 4, 12, 40],
  FlyingHeart: [0],
  GrannyPurse: [0],
  InvisibleProjectile: [0],
};

function notPlayedNames(spawnsIncluded) {
  const names = [];

  // A bomb or a heart started by the stage as Default: only the scalper's drop starts them.
  for (const name of ['Bomb', 'FlyingHeart']) {
    for (let seed = 1; seed <= seeds; seed++) {
      names.push(`effect ${name} seed ${seed}`);
    }
  }

  if (!spawnsIncluded) {
    return names;
  }

  for (const [preset, own] of Object.entries(THROWN_OBJECT_STARTS)) {
    for (const behavior of oldBuild.behaviors) {
      for (const kill of KILL_UPDATES) {
        for (const input of SPAWN_INPUTS) {
          // Any other start than its own; or its own start with the death forced while it exists.
          if (String(behavior) !== own || FORCED_DEATH_UPDATES[preset].includes(kill)) {
            names.push(...SPAWN_STREETS.map((id) => spawnId(preset, behavior, kill, input, id)));
          }
        }
      }
    }
  }

  return names;
}

const notPlayed = new Set(notPlayedNames(!options.includes('--skip-spawns')));
const known = new Set(everything.map((scenario) => scenario.id));
const missing = [...notPlayed].filter((name) => !known.has(name));

if (missing.length > 0) {
  console.error(
    `The list of scenarios that are not played names ${missing.length} that no longer exist, e.g. ${missing[0]}`,
  );
  process.exit(2);
}

const all = everything.filter((scenario) => !notPlayed.has(scenario.id));
const differing = [];
/**
 * Where the old build stops and the game plays on: a blow reads the width of a linked actor that has
 * left (a bomb after its blast, a freed slot). The original reads the byte that stays in the slot; the
 * old build threw, the game answers the last width (9a07b022, now `Partnership` in src/units/partnership.ts). Such a run is compared
 * up to the stop, and counted.
 */
const OLD_BUILD_STOP = 'THROW The actor holds no artwork';
let stoppedOld = 0;

/** Whether two runs agree: in every update, or in every update before the old build's known stop. */
function agree(before, after) {
  if (before.at(-1) !== OLD_BUILD_STOP || after.at(-1) === OLD_BUILD_STOP) {
    return JSON.stringify(before) === JSON.stringify(after);
  }

  stoppedOld++;

  return JSON.stringify(before.slice(0, -1)) === JSON.stringify(after.slice(0, before.length - 1));
}

for (const scenario of all) {
  if (!agree(runOn(oldBuild, scenario, false), runOn(newBuild, scenario, false))) {
    differing.push(scenario);
  }
}

for (const scenario of differing.slice(0, REPORTED)) {
  console.log(
    `${scenario.id}: ${firstDifference(runOn(oldBuild, scenario, true), runOn(newBuild, scenario, true))}`,
  );
}

// Count the differences by the kind of scenario before naming a cause: only the first few are printed.
const byKind = new Map();

for (const scenario of differing) {
  const kind = scenario.id.split(' ').slice(0, 2).join(' ');

  byKind.set(kind, (byKind.get(kind) ?? 0) + 1);
}

for (const [kind, count] of byKind) {
  console.log(`differ: ${count} ${kind}`);
}

if (droppedFields.size > 0) {
  console.log(`dropped fields, left out of both builds: ${[...droppedFields].join(' ')}`);
}

console.log(`not played: ${notPlayed.size}`);
console.log(`compared up to the old build's stop (a linked actor that has left): ${stoppedOld}`);
console.log(`${all.length} scenarios, ${differing.length} differ`);
process.exitCode = differing.length > 0 ? 1 : 0;
