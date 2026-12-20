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
// numbers and the same input; after every update a hash of every field of the record of everyone in the
// street, in the order they came in, and of the shared counters is compared. A refactoring of the actors
// is correct when no scenario differs.
//
// The scenarios: every fighter alone beside the player at two distances, crowds, the thrown objects
// and effects, and five street openings, each with a random input script (walking, striking, jumping,
// ducking) and seven random interventions: an entity loses its stamina, its timer runs out, it leaves
// the street in the middle of its script, the player dies, an entity is hit by any impact or any signal
// (lifts, knockbacks, transformations, links), with the player moved beside it half the time. Then
// every spawn preset with every behavior, killed at several updates. Exit code 1 when anything
// differs, with the first differing update and fields of the first differing scenarios.
import { currentName } from '../../tests/adapters/recorded/names.mjs';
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
  'ThugFromRight',
  'ThugFromLeft',
  'Dribbler',
  'GrannyFromRight',
  'GrannyFromLeft',
  'Gorilla',
  'Bulldog',
  'BlackBelt',
  'Bruiser',
  'Shorty',
  'InvisibleShorty',
  'Biker',
];
const CROWDS = [
  ['Bulldog', 'ThugFromRight'],
  ['Gorilla', 'BlackBelt'],
  ['Dribbler', 'Bruiser'],
  ['GrannyFromRight', 'BlackBelt'],
  ['GrannyFromLeft', 'GrannyFromRight'],
  ['Bulldog', 'Gorilla'],
  // A biker takes both places: behind a walker it never comes in, so the crowds leave it out.
  ['Bulldog', 'Shorty'],
  ['Gorilla', 'Shorty'],
  ['ThugFromLeft', 'ThugFromRight'],
  ['BlackBelt', 'Bruiser'],
];
const EFFECTS = [
  'Banana',
  'GrannyPurse',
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
const LAUNCHED_LOCKED = new Set(['Banana', 'Basketball', 'SpeechBubble']);
/** `Interruption.ByNothing`, called `ActionMode.Locked` in older builds. */
const LOCKED = 2;
const SPAWN_INPUTS = [
  [0, 500],
  [0, 20],
  [16, 100],
];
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
 * How the build being run presents a unit's record: its own `unitRow` (tests/adapters/unit-record.mjs),
 * which is handed the record and how the street names another unit.
 */
let rowForm = (entity) => entity;
let recordedCounters;

/** Fields the new build no longer has (see --dropped-field): left out of every row, both builds'. */
let droppedFields = new Set();

/** An error a build threw, as one line of a scenario's record. */
function thrown(error) {
  const message = error.message.replace(/(?<=\bKind )[\w-]+/, currentName);

  return `THROW ${message.slice(0, 80)}`;
}

/** A row's fields that name another unit: the same name in every build (`Street.name`). */
const NAMES_A_UNIT = new Set(['partner', 'target']);

/** Every field of an entity record, and the picture of a pose, as one line. */
function rowOf(street, entity) {
  const fields = [];

  const recorded = rowForm(entity, street.name);

  for (const [key, raw] of Object.entries(recorded)) {
    if (droppedFields.has(key) || street.leftOut(key)) {
      continue;
    }

    const value = NAMES_A_UNIT.has(key) ? street.named(raw) : raw;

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
  if (services?.controls) {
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
 * The impacts only the player deals. No hit lands one on him, and the game has no answer to one, so he
 * is not given them.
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
  const { unitRow, recordedCounters } = await here('tests/adapters/unit-record.mjs');
  const [spawnPresets, action, streets, stage, components, motion, buttons] = await Promise.all([
    // Older builds exported a table. Current builds derive their presets from the game below.
    here('dist/entities/spawn-presets.js')
      .catch(() => unitModule(root, 'kinds.js'))
      .catch(() => ({})),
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
    here('dist/game/keyboard.js')
      .catch(() => here('dist/keyboard/index.js'))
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
  const createGame = components.game
    ? (options) => components.game({ ...options })
    : (options) => new (components.GameComponents ?? components.Game)(options);

  return {
    presets: spawnPresets.SpawnPreset ?? presetsOf(createGame),
    // The guard impact no hit delivers is left out where a build still has it, so the draws index the same list.
    impacts: valuesByName(Impact, ['Guard']),
    dealtByPlayerOnly: new Set(DEALT_BY_PLAYER_ONLY.map((name) => Impact[name])),
    signals: valuesByName(signals.UnitSignal ?? signals.ActorSignal),
    behaviors: Object.values(action.SpawnBehavior),
    // The shipped list moved from its own module into the game's on 2026-12-17.
    streets: streets.SHIPPED_STREETS ?? components.SHIPPED_STREETS ?? streets.ORIGINAL_STREETS,
    startCast: (options) => stageWithStreet(stage.startCast(options)),
    startStreet: (options) => stageWithStreet(stage.startStreet(options)),
    // One Game since 2026-12-17; before, GameComponents held the parts.
    newGame: (options) => gameWithStreet(createGame(options)),
    startMotion: motionStarter(motion),
    heldButtons: heldButtonsOf(buttons),
    unitRow,
    recordedCounters,
  };
}

/**
 * Who is in a game's street, in the order they came in, whichever way the build holds them: what the
 * scenarios ask of a street.
 *
 * - `present()`: the records of everyone in the street, in the order they came in.
 * - `player()`: the player's record, which stays when he is gone.
 * - `unitOf(record)`: the unit of a record.
 * - `leave(record)`: the unit leaves the street, as the game makes one leave.
 * - `empty()`: everyone leaves, as a stage's start does.
 * - `comeIn(spawn, behavior)`: a unit comes in alone; its record, or undefined when the street refused it.
 * - `name(record)`: how a row names another unit: 'player', or 'arrival n' among the others in the street.
 * - `named(value)`: the same name for what the build's own row holds of another unit.
 * - `leftOut(key)`: whether a key of the build's row says where the build keeps the record, not what
 *   the unit does.
 */
function streetOf(game, stageRecords) {
  return typeof game.units?.present === 'function'
    ? listedStreet(game)
    : slotStreet(game, stageRecords);
}

function nameAmong(present, player, record) {
  if (record === player) {
    return 'player';
  }

  const arrival = present.filter((other) => other !== player).indexOf(record);

  return arrival < 0 ? 'gone' : `arrival ${String(arrival + 1)}`;
}

/** The street of a build that holds its units as a list (since 2026-12-18). */
function listedStreet(game) {
  const { units } = game;
  const { spawner } = game.playfield;
  const present = () => units.present().map(({ state }) => state);

  return {
    present,
    player: () => units.player,
    unitOf: (record) => units.unitOf(record),
    leave(record) {
      units.leave(record);

      if (present().includes(record)) {
        throw new Error('Leaving the street did not take the unit out of it in this build');
      }
    },
    empty: () => units.clear(),
    comeIn(spawn, behavior) {
      return spawner.spawn(spawn, behavior) === 'spawned' ? present().at(-1) : undefined;
    },
    name: (record) => nameAmong(present(), units.player, record),
    // The build's own row names another unit through `name` already.
    named: (value) => value,
    leftOut: () => false,
  };
}

/**
 * The street of a build from before 2026-12-18, which holds five slots: a static array of records, the
 * player's first, that a unit takes while it is in the street. The order of arrival is not held by such
 * a build: it is kept here, by looking at the slots every time the street is asked who is present (after
 * every update), so a unit that came in is paired with the unit of a list build that came in at the same
 * turn.
 */
function slotStreet(game, stageRecords) {
  // A build from before #1389 calls the slots its entities.
  const pool = game.slots ?? game.entities;
  const records = stageRecords ?? pool.items;
  const spawner = game.spawner ?? game.entityAssets;
  const numberOf = (record) => record.index ?? record.slot ?? records.indexOf(record);
  /** The numbers of the slots the build itself counts as in use: it asks its own pool, not a constant of the tool. */
  const inUse = () => new Set([...pool.inUse()].map(numberOf));
  const player = () => pool.player ?? records[0];
  const arrived = [];

  const present = () => {
    const used = inUse();

    for (let at = arrived.length - 1; at >= 0; at--) {
      if (!used.has(numberOf(arrived[at]))) {
        arrived.splice(at, 1);
      }
    }

    for (const record of records) {
      if (used.has(numberOf(record)) && !arrived.includes(record)) {
        arrived.push(record);
      }
    }

    return [...arrived];
  };

  return {
    present,
    player,
    unitOf: (record) => (game.units ?? game.actors).get(numberOf(record)),
    leave(record) {
      spawner.leaveRoom(record);
      record.role = undefined;

      if (inUse().has(numberOf(record))) {
        throw new Error('Leaving the street did not take the unit out of it in this build');
      }
    },
    empty: () => (spawner.clearSlots ?? spawner.resetEntityPool).call(spawner),
    comeIn(spawn, behavior) {
      // The first slot is the player's; the unit comes into the one after it.
      const record = records[1];
      // Builds before #1063 took the slot number, later ones take the record, and their pool hands out
      // the free record to spawn into (`lowestFreeWithRoom`, earlier `lowestFreeEntityWithRoom`, `findSpawnEntity`).
      const takesRecord =
        typeof pool.lowestFreeWithRoom === 'function' ||
        typeof pool.lowestFreeEntityWithRoom === 'function' ||
        typeof pool.findSpawnEntity === 'function';
      // Builds before the spawner was named spawn as initializeEntityFromDescriptor.
      const spawned = (spawner.spawn ?? spawner.initializeEntityFromDescriptor).call(
        spawner,
        takesRecord ? record : 1,
        spawn,
        behavior,
      );

      // Builds before #1063 answer with an object, later ones with a word.
      return (spawned.initialized ?? spawned === 'spawned') ? record : undefined;
    },
    name: (record) => nameAmong(present(), player(), record),
    // The build's row holds another unit as the number of its slot.
    named: (value) =>
      typeof value === 'number' ? nameAmong(present(), player(), records[value]) : value,
    // The number of the record's slot.
    leftOut: (key) => key === 'index',
  };
}

const streets = new WeakMap();

/** A game under the names it has now, with its street (`streetOf`). */
function gameWithStreet(game, stageRecords) {
  // The spawner and the update of the actions are parts of the playfield since 2026-12-17.
  if (game.playfield) {
    game.units ??= game.playfield.units;
    game.spawner = game.playfield.spawner ?? game.playfield;
    game.actionFrames = game.units?.advanceAnimations
      ? {
          advanceAnimations: (services) => game.units.advanceAnimations(services),
          createServices: (options) => options,
        }
      : game.playfield;
  }

  const { actionFrames } = game;

  actionFrames.createServices ??=
    actionFrames.createEntityActionServices ??
    ((options) => ({ ...options, leaveRoom: game.playfield.spawner.leaveRoom }));
  actionFrames.advanceAnimations ??= actionFrames.advanceEntityActionFrames;
  streets.set(game, streetOf(game, stageRecords));

  return game;
}

/** The same for a stage of the build's play-stage adapter, which holds the records of a build with slots. */
function stageWithStreet(stage) {
  gameWithStreet(stage.game, stage.slots ?? stage.entities);
  stage.street = streets.get(stage.game);

  return stage;
}

/**
 * The values all actors of a kind share, wherever the build keeps them: in a record shared by kind,
 * or (an older build) as fields of the entity pool.
 */
function sharedCounters(game) {
  // An older build's pool of entity records; a build that holds its units as a list has none.
  const pool = game.slots ?? game.entities ?? {};
  // A build keeps them as plain values of the cast, or (an older one) by kind, or as pool fields.
  const shared = recordedCounters ? recordedCounters(game.cast.shared) : game.cast?.shared;
  const kinds = game.cast?.sharedByKind;

  return [
    kinds?.player?.jumpMomentum ?? pool.player?.jumpMomentum ?? pool.jumpMomentum,
    (shared?.recovery ?? kinds?.effect.recovery ?? pool.recovery)?.ticksRemaining,
    shared || kinds
      ? (kinds?.effect.verticalPhase ?? lastHeightPhases.get(shared ?? kinds) ?? 0)
      : pool.verticalPhase,
    shared?.facingSnapshot ?? kinds?.effect.facingSnapshot ?? pool.facingSnapshot,
    shared?.armsKeepSwinging ?? kinds?.gorilla.armsKeepSwinging ?? pool.linkedCommandBypass,
    shared?.throwChancePercent ?? kinds?.granny.throwChancePercent,
  ];
}

/**
 * Seven things that happen to the entities of a run at random updates. Each picks one of the others by
 * its turn of arrival among those in the street when it happens (the first to `cast`-th); nothing happens
 * when the street holds fewer.
 */
function interventionsFor(build, seed, cast) {
  const random = lcg(seed * 31 + 7);
  const interventions = [];

  for (let n = 0; n < 7; n++) {
    const at = 10 + random(220);
    const kind = random(9);
    const arrival = 1 + random(Math.max(1, cast));

    interventions.push({
      at,
      // What an intervention picks (the impact, the signal, the side) is drawn when it happens.
      apply({ street }) {
        const player = street.player();
        const entity = street.present().filter((record) => record !== player)[arrival - 1];

        if (!entity) {
          return;
        }

        const actor = street.unitOf(entity);

        if (kind === 0) {
          entity.health = 0;
        } else if (kind === 1) {
          entity.timeout.passed = true;
        } else if (kind === 2) {
          street.leave(entity);
        } else if (kind === 3) {
          player.health = 0;
        } else if (kind === 5 || kind === 6) {
          const impact = build.impacts[random(build.impacts.length)];

          if (entity !== player || !build.dealtByPlayerOnly.has(impact)) {
            actor?.requestImpact(impact);
          }
        } else if (kind === 7) {
          actor?.requestSignal(build.signals[random(build.signals.length)]);
        } else if (kind === 8) {
          if (actor) {
            actor.requestImpact(build.impacts[random(build.impacts.length)]);
            player.x = entity.x + (random(2) ? 12 : -12);
          }
        } else {
          entity.x = Math.max(0, player.x + (random(2) ? 20 : -20));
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

    const rows = stage.street.present().map((record) => rowOf(stage.street, record));
    const shared = [
      stage.game.audio.playing?.name ?? stage.game.audio.playing,
      ...sharedCounters(stage.game),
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

    for (const name of sharedEffects) {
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
                streetIndex: streetId - 1,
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

/** What the spawner takes: the spawn itself, or (a build from before #1388) its name, which it looks up. */
function spawnOrName(game, spawner, name) {
  return spawner.spawns === undefined && game.cast.spawns?.[name] !== undefined
    ? game.cast.spawns[name]
    : name;
}

/** A build's spawns by a PascalCase name (player, thug-from-right: Player, ThugFromRight). */
function presetsOf(createGame) {
  const game = createGame({ randomInteger: () => 0 });

  return Object.fromEntries(
    Object.keys(game.cast.spawns).map((name) => [
      currentName(name).replace(/(^|-)(\w)/g, (_, dash, letter) => letter.toUpperCase()),
      name,
    ]),
  );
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
    // Only shared spawns can be placed beside the player in both builds.
    // The fighter scenarios cover attacks that used to spawn separate units.
    if (presetName === 'Player' || !(presetName in newBuild.presets)) {
      continue;
    }

    for (const behavior of oldBuild.behaviors) {
      for (const kill of KILL_UPDATES) {
        for (const [streetNumber, [hold, playerX]] of SPAWN_STREETS.flatMap((id) =>
          SPAWN_INPUTS.map((input) => [id, input]),
        )) {
          list.push({
            id: spawnId(presetName, behavior, kill, [hold, playerX], streetNumber),
            run(build, keepRows) {
              // Older builds take the random numbers as the first argument, newer ones as the option of that name.
              const random = Object.assign(() => 0, { randomInteger: () => 0 });
              const game = build.newGame(random);

              // Builds before the spawner was named have it as entityAssets.
              const spawner = game.spawner ?? game.entityAssets;
              const street = streets.get(game);

              street.empty();
              // Builds before the street line was named still keep their height lanes in a table to fill.
              game.session.initializeEntityHeightLanes?.();

              // Builds before the sessions had a folder of their own chose the street through the session.
              if (game.session.selectStartingStage) {
                game.session.selectStartingStage(streetNumber);
              } else if ('streetIndex' in game.session.active) {
                game.session.active.streetIndex = streetNumber - 1;
              } else {
                game.session.active.streetId = streetNumber;
              }

              street.player().x = playerX;
              let entity;

              try {
                entity = street.comeIn(
                  spawnOrName(game, spawner, build.presets[presetName]),
                  behavior,
                );

                if (entity === undefined) {
                  return ['not initialized'];
                }
              } catch (error) {
                return [thrown(error)];
              }

              if (LAUNCHED_LOCKED.has(presetName)) {
                entity.actionMode = LOCKED;
              }

              build.startMotion(entity);
              const services = game.actionFrames.createServices({
                controls: {},
                redrawLives() {},
              });

              holdButtons({ game, services }, () => build.heldButtons(hold));
              const records = [];

              for (let update = 0; update < SPAWN_UPDATES; update++) {
                if (update === kill) {
                  entity.health = 0;
                }

                try {
                  game.actionFrames.advanceAnimations(services);
                } catch (error) {
                  records.push(thrown(error));
                  break;
                }

                const rows = [rowOf(street, entity)];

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

    if (before.rows.length !== after.rows.length) {
      changes.push(`in the street: ${before.rows.length} against ${after.rows.length}`);
    }

    // The rows are in the order of arrival: the first is the player's while he is in the street.
    before.rows.forEach((row, arrival) => {
      const now = new Map(after.rows[arrival]?.split(',').map((field) => field.split('=')));

      for (const field of row.split(',')) {
        const [name, value] = field.split('=');

        if (now.get(name) !== value) {
          changes.push(`unit ${arrival} ${name}: ${value} against ${now.get(name)}`);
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
const sharedEffects = EFFECTS.filter(
  (name) => name in oldBuild.presets && name in newBuild.presets,
);

// Report every standalone scenario lost or added across a change to the roster.
for (const name of new Set([...Object.keys(oldBuild.presets), ...Object.keys(newBuild.presets)])) {
  if (name in oldBuild.presets !== name in newBuild.presets) {
    console.error(`Skipping the standalone spawn of ${name}, present in only one build`);
  }
}

/**
 * Hold right for a few updates in a stage with nobody to fight, and stop unless the player moves. A
 * build that ignored the buttons it is handed (a renamed method, a changed type) would otherwise
 * agree with the other on idle play and pass.
 */
function provePlayerMoves(build, label) {
  const stage = build.startCast({ cast: [], playerX: 100, random: lcg(1) });
  const before = stage.street.player().x;

  holdButtons(stage, () => build.heldButtons(BUTTONS.right));

  for (let update = 0; update < 8; update++) {
    playUpdate(stage);
  }

  if (stage.street.player().x === before) {
    throw new Error(`The ${label} build did not move the player with the right button held`);
  }
}

provePlayerMoves(oldBuild, 'old');
provePlayerMoves(newBuild, 'new');

/** Run a scenario on a build; the new build's unit factors apply to what it reports. */
function runOn(build, scenario, keepRows) {
  unitFactors = build === newBuild ? newUnits : new Map();
  rowForm = build.unitRow;
  recordedCounters = build.recordedCounters;

  return scenario.run(build, keepRows);
}

const everything = [
  ...scenarios(seeds),
  ...(options.includes('--skip-spawns') ? [] : spawnScenarios(oldBuild)),
];

/**
 * Scenarios of starts the game never makes, left out of the comparison, each class by name. The old
 * ThrownObjectActor served the bomb, the heart, the granny's purse and the invisible projectile alike;
 * each is now its own class that accepts only the one start the game gives it (Shorty's drop, the
 * granny's throw), and a death response the game never reaches was removed. Provenance, the writer
 * traces and the pin of the real plays (tests/recordings/props-play.test.mjs): the entry "The thrown objects'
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

  // A bomb or a heart started by the stage as Default: only Shorty's drop starts them.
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
 * left (a bomb after its blast, a unit an intervention took out). The old build threw, the game answers the last width (9a07b022, now `Partnership` in src/units/partnership.ts). Such a run is compared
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
