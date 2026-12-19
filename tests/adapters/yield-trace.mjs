import { recordedName, recordedPlayerAction } from './recorded/names.mjs';
// Runs one behavior generator of a unit by hand and records everything that makes its timing and
// effects, in the game's own terms: each yielded signal with the unit's state after it, and every call
// the generator makes to the unit's own methods (name, arguments, result), in order. Sub-generators are
// transparent (yield* delegation shows only as the yields), so a split into named sub-generators keeps
// the trace.
import { createHash } from 'node:crypto';
import * as actions from '../../dist/units/player.js';
import { game as createGame } from '../../dist/game/game.js';
import { Contact } from '../../dist/units/enemies/index.js';
import { Interruption } from '../../dist/units/state.js';
import { useMode } from './session-probe.mjs';
import { hitName } from './shipped-hits.mjs';
import { isUnitState, poolRecord, poseName, spawnName, unitRecord } from './unit-record.mjs';
import { bringIn, emptyStreet, namesOf } from './street-units.mjs';

const MAX_YIELDS = 400;
// Recorded orders name their old action constructors.
const actionNames = new Map(
  Object.entries(actions).map(([action, play]) => {
    const name = recordedPlayerAction(action);

    return [play, name[0].toUpperCase() + name.slice(1)];
  }),
);

/**
 * The steps of the per-update action cycle and the plumbing between choosing a behavior and running it:
 * not part of what a behavior does, so a call to one is not recorded; what they write is in each step.
 */
const UNRECORDED = new Set([
  'refreshAction',
  'selectFacing',
  'startSelection',
  'setInterruption',
  'stop',
  'start',
  'createAnimation',
  'replaceBehavior',
  'transition',
  'initialBehavior',
  // These queries ran inside the old combat engine. The trace records the move's
  // strike request, its result and the resulting state at every yield.
  'canStrike',
  'partnerWidth',
]);

/** A value of a call or a step as plain data: units, their records, poses, spawns, hits and functions by name. */
function plain(game) {
  const seen = new WeakSet();
  const name = namesOf(game.playfield.units);

  return (key, value) => {
    if (value === undefined) {
      return null;
    }

    if (typeof value === 'function') {
      return `function ${actionNames.get(value) ?? value.name}`;
    }

    if (value === null || typeof value !== 'object') {
      return recordedName(value);
    }

    if (value === game) {
      return 'game';
    }

    if (isUnitState(value)) {
      return `record of ${name(value)}`;
    }

    if ('state' in value && 'game' in value) {
      return name(value.state);
    }

    // The pinned calls recorded tracks before the middle part was restored. The two
    // voices wired to the original speaker now occupy part indices 0 and 2.
    if ('parts' in value && 'entersAfterSteps' in value) {
      const { parts, entersAfterSteps, pauseSteps } = value;
      const voices = parts.filter((_, index) => index !== 1);

      return { voices, entersAfterSteps, pauseSteps };
    }

    // The old call supplied a whole player pose. The recording names FightingStance
    // and DuckLow by their former names. Only the anchor was ever used.
    // Leave unexpected distances visible so a changed contact point fails the trace.
    if (value === Contact.upright && value.anchor === 52) {
      return 'pose player.Ready';
    }

    if (value === Contact.low && value.anchor === 48) {
      return 'pose player.Crouch';
    }

    if (isStep(value)) {
      return recordedStep(value);
    }

    if ('impact' in value && 'contactAhead' in value) {
      return `hit ${hitName(value)}`;
    }

    const pose = poseName(value);

    if ('image' in value && pose) {
      return `pose ${pose}`;
    }

    const spawn = spawnName(value);

    if (spawn !== value && typeof spawn === 'string') {
      return `spawn ${spawn}`;
    }

    if (seen.has(value)) {
      return '[again]';
    }

    seen.add(value);

    return value;
  };
}

function isStep(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    'pose' in value &&
    Object.keys(value).every((key) =>
      ['pose', 'milliseconds', 'shift', 'ground', 'unitsPerSecond', 'stop'].includes(key),
    )
  );
}

/** Project authored time and speed onto the units stored in the recorded move traces. */
function recordedStep({ pose, milliseconds, shift, ground, unitsPerSecond, stop }) {
  const turnsPerSecond = 18;

  return {
    pose,
    hold: Math.max(1, Math.round(((milliseconds ?? 0) * turnsPerSecond) / 1000)),
    verticalStep: ground ? 'ground' : 0 - (shift ?? 0),
    motion:
      unitsPerSecond === undefined
        ? stop
          ? 'stop'
          : 'preserve'
        : { speed: unitsPerSecond / turnsPerSecond },
  };
}

/** Steps (a frame of a pose and its hold) carry their pose by name. */
function stepTerms(value) {
  if (Array.isArray(value)) {
    return value.map(stepTerms);
  }

  return isStep(value)
    ? { ...recordedStep(value), pose: poseName(value.pose) ?? value.pose }
    : value;
}

/** Where the player stands and is seen, and where the unit of the preset does. */
const PLAYER_X = 100;
const UNIT_X = 150;

/**
 * The player comes in, then a unit of `preset`, then one of each of `occupy` (to make artwork variants
 * unavailable); the behavior of the preset's unit is run, or the player's with `who: 'player'`.
 * `scripted` replaces a unit method's results with a fixed list (then falls back to the real one);
 * `anotherPass` answers the passes of a counted stretch. `setup` gets the game and the two units
 * (`{ player, unit }`).
 */
export function traceBehavior({
  preset,
  method,
  who = 'unit',
  via,
  script,
  scripted = {},
  start,
  occupy = [],
  random,
  setup,
  detailed = false,
}) {
  let draws = 0;
  const game = createGame({ randomInteger: random ?? ((limit) => (++draws * 37) % limit) });
  const terms = () => plain(game);

  useMode(game, 1);
  game.session.turn = 'first';
  game.session.active.streetIndex = 0;
  emptyStreet(game);
  const playerUnit = bringIn(game, 'player', { at: PLAYER_X });
  const unit = bringIn(game, preset, { at: UNIT_X });

  for (const other of occupy) {
    bringIn(game, other);
  }

  const originalSelection = playerUnit.readSelection;

  setup?.(game, { player: playerUnit, unit });

  const actor = who === 'player' ? playerUnit : unit;
  const name = namesOf(game.playfield.units);

  actor.beforeFrame();
  const log = [];
  const queues = Object.fromEntries(Object.entries(scripted).map(([k, v]) => [k, [...v]]));
  const answer = (name, real) => {
    const queue = queues[name];

    return queue && queue.length > 0 ? queue.shift() : real();
  };

  const record = (name, supplied, result) => {
    let args = supplied;

    // The original recordings describe a single reaction as a test, a factory and optional policy.
    if (name === 'react' && args.length === 2) {
      const [phase, { when, play, setAside }] = args;

      args = [
        phase,
        when.name === 'when' ? 'function ' : when,
        { create: play.name === 'play' ? 'function create' : play },
      ];

      if (setAside !== undefined) {
        args.push({ setAside });
      }
    }

    log.push([
      name,
      JSON.stringify(stepTerms(args), terms()),
      JSON.stringify(stepTerms(result), terms()) ?? 'undefined',
    ]);
  };

  // The recorded boundary is the move being stepped. A refresh advances a
  // separate generator, and a scripted input reader owns its own nested calls.
  const externalReader = playerUnit.readSelection !== originalSelection;
  let refreshing = false;
  let insideDelegate = false;
  const recording = (name, value, receiver) => {
    const isGenerator = value.constructor.name === 'GeneratorFunction';

    return (...args) => {
      if (insideDelegate || isGenerator) {
        return value.apply(receiver, args);
      }

      if (name === 'countedPasses') {
        const count = value.apply(receiver, args);

        return {
          another() {
            const more = answer('anotherPass', () => count.another());

            record('anotherPass', [args[0]], more);

            return more;
          },
        };
      }

      if (name === 'carriedCountLeft') {
        const more = answer('anotherPass', () => value.apply(receiver, args));

        record(name, args, more);

        return more;
      }

      // The scripted answer of the exit band stands in for its release too.
      if (name === 'roamFreely' && queues.isInExitBand?.length) {
        return undefined;
      }

      if (UNRECORDED.has(name)) {
        return value.apply(receiver, args);
      }

      const result = answer(name, () => {
        const previous = refreshing;

        refreshing ||= name === 'refresh';
        insideDelegate =
          (name === 'advance' && refreshing && (actor !== playerUnit || externalReader)) ||
          (name === 'readSelection' && actor === playerUnit && value !== originalSelection);

        try {
          return value.apply(receiver, args);
        } finally {
          refreshing = previous;
          insideDelegate = false;
        }
      });

      if (name === 'advance') {
        // The recording included two callbacks and a copy of the actor’s removal flag.
        record(name, [{ leaveRoom: 'function leaveRoom', redrawLives: 'function redrawLives' }], {
          kind: 'unit',
          removed: receiver.removed,
        });
      } else {
        record(name, args, result);
      }

      return result;
    };
  };

  // Factory methods close over this exact unit. Watch it in place, including nested calls.
  actor.commandUnchanged ??= () => false;

  for (const [name, { value }] of Object.entries(Object.getOwnPropertyDescriptors(actor))) {
    if (typeof value === 'function') {
      actor[name] = recording(name, value, actor);
    }
  }

  const helper = via ? actor[via] : actor;

  // Every scenario that names a start is a reaction to a blow or to dying, which nothing may interrupt
  // in the first line of its behavior; the script is run bare here.
  if (start) {
    actor.setInterruption(Interruption.ByNothing);
  }

  const generator = script ? script(actor) : helper[method]();
  const steps = [];

  for (let count = 0; count < MAX_YIELDS; count++) {
    const { value, done } = generator.next();
    const { state } = actor;
    const player = playerUnit.state;

    steps.push([
      JSON.stringify(stepTerms(value), terms()) ?? 'undefined',
      poseName(state.selectedPose),
      state.shownFrame.framesLeft,
      state.actionMode,
      state.y,
      JSON.stringify(state.standing, terms()),
      state.health,
      state.facing,
      state.direction,
      JSON.stringify(actor.control.lastSelection?.identity, terms()) ?? 'undefined',
      recordedName(state.role),
      player.health,
      draws,
      log.splice(0),
      ...(detailed
        ? [
            // The records are plain data already, with every unit under its name.
            JSON.stringify([
              unitRecord(state, name),
              unitRecord(player, name),
              poolRecord(game.playfield.units, game.cast.shared).shared,
            ]),
          ]
        : []),
    ]);

    if (done) {
      break;
    }
  }

  return steps;
}

export function traceDigest(steps) {
  return createHash('sha256').update(JSON.stringify(steps)).digest('hex');
}
