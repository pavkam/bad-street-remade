import { useMode } from './session-probe.mjs';
import { selectorOfCue } from './recorded/cue-numbers.mjs';
import { lastHeightPhase } from './recorded/last-height-phase.mjs';
import { recordedJumpMomentum } from './recorded/jump-momentum.mjs';
import { hitName } from './shipped-hits.mjs';
import { recordedAuthoring } from './recorded/recorded-authoring.mjs';
import {
  buttonsAsBytes,
  recordedIdentity as buttonsRecordedIdentity,
  maskOfOrder,
} from './buttons.mjs';
import { recordedInteractionFar } from './recorded/recorded-interaction.mjs';
import { createHash } from 'node:crypto';
import { recordedPoseName } from './recorded/pose-order.mjs';
import { recordedEntity } from './recorded/recorded-entity.mjs';
import { recordedVariants, variantNumber } from './recorded/recorded-variants.mjs';
import {
  FIRST_ABSOLUTE_SELECTOR,
  identityOfPose,
  localNumber,
  selectorOfPose,
} from './recorded/pose-numbers.mjs';
import {
  RECORDED_GUARD_SLOTS,
  RECORDED_RECOVERY_SLOTS,
  RECORDED_THROWN_SLOTS,
} from './recorded/recorded-selectors.mjs';
import { recordedSelectorOf } from './recorded/recorded-poses.mjs';
import { kindNumber, recordedNames, roleByte } from './recorded/kind-numbers.mjs';
import { UnitKind } from '../../dist/units/kinds.js';
import { STRIDE } from '../../dist/units/enemies/walks.js';
import { Idle } from '../../dist/units/player/actions/index.js';
import { Game } from '../../dist/game/game.js';
import { Interruption } from '../../dist/units/state.js';

const RECORDED_SLOTS = {
  ...RECORDED_THROWN_SLOTS,
  ...RECORDED_GUARD_SLOTS,
  ...RECORDED_RECOVERY_SLOTS,
};

const MAX_YIELDS = 400;

/**
 * The steps of the per-update action cycle that a behavior reaches through refresh() were once
 * methods of the actor and are now functions in units/action-cycle.ts. They are not part of what a
 * behavior does, so a call to one is not recorded, whichever form it takes; what they write
 * (the facing, the direction and the last selection) is in each recorded step instead. The digests
 * are recorded with this rule on the code that still had the methods.
 */
const CYCLE_STEPS = new Set([
  'refreshAction',
  'selectFacing',
  'startSelection',
  // The pins saw the write of the interruption as a field write, not as a call; the detailed
  // record after the next call or yield still shows it.
  'setInterruption',
  // The release half of clearBoundaryModeAndCheckExitBand; its write shows in the record the question
  // after it takes.
  'roamFreely',
]);

/**
 * The one-caller helpers that #597 step 2 writes into their callers. The detailed trace does not
 * record a call to one (it no longer exists as a method afterwards), but it records the actor's whole
 * record after every call that remains and after every yield, so what the helper wrote, and when,
 * still shows in the next record.
 */
const INLINED_HELPERS = new Set([
  // Installs the reaction the bulldog's leap and its missed bite each installed with react.
  'biteInFlight',
  // What one enemy launches from several places, and the parts of its moves that several share.
  'launchBlade',
  // How striking and throwing make the other actor their partner.
  'becomePartnerOf',
  // What a blow costs and earns, in one call; the pins recorded the two it makes.
  'payBlow',
  'say',
  'rise',
  'comeDown',
  'upperCut',
  'lowerCut',
  'drift',
  'touchesPlayer',
  'faceAsAttacker',
  'faceAlongHeading',
  'faceLeftOrReverse',
  'faceLinkedActor',
  'saveAssetVariant',
  'restoreAssetVariant',
  'assignCurrentAssetEffect',
  'assignCurrentAssetAction',
  'snapshotFacingAndSuppressBoundaryMode',
  'playerFacesRight',
  // Installs the same reaction the scripts used to install with react.
  'leaveAtScreenEdge',
  // Installs the reaction that the scripts installed with react, its test setting its own response.
  'whenHoldEnds',
]);

/**
 * The plumbing between choosing a behavior and running it (beginBehavior -> replaceBehavior -> start ->
 * createAnimation -> stop, and refresh -> transition). The plumbing trace does not name these, so the
 * classes that implement them can be merged; the whole records around them still show what they did.
 */
/** The names the pins recorded for actor methods that have since been renamed. */
const RECORDED_NAMES = {
  timeOut: 'triggerEntityTimeoutAction',
  clearLinkAndPlaceOnRight: 'clearLinkAndConditionallyPlaceEntityOnRight',
  endHeldStrikeSound: 'restoreMusicAfterImpactSound',
  // One call, which released the actor from the field and asked about the exit band, is two now.
  isInExitBand: 'clearBoundaryModeAndCheckExitBand',
  // The flag was the call currentRoleIsFatty().
  tooHeavyToLift: 'currentRoleIsFatty',
  // The gorilla's signal to its arms was the linked-command bypass.
  keepArmsSwinging: 'enableLinkedCommandBypass',
  letArmsEnd: 'disableLinkedCommandBypass',
  shouldKeepSwinging: 'compareLinkedCommandUnlessBypassed',
  carriedCountLeft: 'repeat',
  isBeyondEntryLimit: 'passesEntryLimit',
  alignPartnerAnchor: 'alignLinkedAnchor',
  partnerCommandMatches: 'linkedCommandMatches',
  partnerActionActive: 'linkedActionActive',
  partnerAllowsFollowup: 'linkedActorAllowsFollowup',
  copyPartnerMovementFacing: 'copyLinkedMovementFacing',
  takePartner: 'linkedTo',
  roamAndReturn: 'useNormalBoundaryMode',
  keepInsideStreet: 'useReactiveBoundaryMode',
  changeSize: 'replaceAsset',
  strike: 'interact',
  launch: 'spawn',
  loseStamina: 'hurt',
  setAsideAction: 'saveCurrentAction',
  requestBlowResponse: 'shortenRendererResponse',
  // The pins recorded the draw against its threshold: `randomAtLeast(200 - 2 * percent)`.
  chance: 'randomAtLeast',
  obey: 'inputSelection',
};

/**
 * The pins saw the player choose a move himself: movementMove('idle'), then movementChoice with the
 * directions held, then the selection, and inputSelection around it all. The game chooses now and he is
 * handed the order, so these calls are told from it. No scenario holds a button when he asks, so the
 * one order they can meet is to stand.
 */
function recordedStand(action) {
  if (action !== Idle) {
    throw new Error(`The player was asked for ${action.name}: no scenario holds a button`);
  }

  const directions = { up: false, down: false, left: false, right: false };

  return [
    ['movementMove', JSON.stringify(['idle']), 'undefined'],
    ['movementChoice', JSON.stringify([directions]), 'undefined'],
  ];
}

/**
 * The pins ran the player's movement and reaction moves on the actor itself, not on the traced copy,
 * so what those moves call was not recorded (the attack moves, and what the scenario names, were). How
 * an attack ends and whether its order still stands were movement moves then. Their calls are told by
 * the file and the method they come from.
 */
const UNRECORDED_CALLERS =
  /player\/(reactions\/|actions\/(idle|crouch|land|walk|jump)\.js)|\.(settle|stillAsked|targetIs) \(/;

const PLUMBING = new Set(['stop', 'start', 'createAnimation', 'replaceBehavior', 'transition']);

/** The actor's whole record, the player's, and the counters shared between entities. */
function wholeRecord(game, slot) {
  const { slots } = game;

  return JSON.stringify([
    recordedEntity(slots.items[slot]),
    recordedEntity(slots.items[0]),
    game.cast.shared.facingSnapshot,
    recordedJumpMomentum(game.slots),
    lastHeightPhase(game.cast.shared),
    recordedInteractionFar(slots),
  ]);
}

/**
 * Runs one behavior generator of an actor by hand and records everything that makes its timing and
 * effects: each yielded signal with the entity's record after it, and every call the generator makes
 * to the actor's own methods (name, arguments, result), in order. Sub-generators are transparent
 * (yield* delegation shows only as the yields), so a split into named sub-generators keeps the trace.
 *
 * `scripted` replaces an actor method's results with a fixed list (then falls back to the real one).
 * `occupy` spawns those presets into the other slots first, to make artwork variants unavailable.
 */
/**
 * A step's pose in the form the digests were recorded in: an own-sheet pose by its number in the
 * sheet, a pose of another sheet as `{ borrowed: { sheet, pose } }`, a role by its name, except
 * that the mafioso's stride, which every walking family shares, named poses 0, 1 and 2 then.
 */
function recordedPoses(value, kind) {
  if (Array.isArray(value)) {
    return value.map((item) => recordedPoses(item, kind));
  }

  // Only steps carry poses; anything else (an actor, an artwork variant) is left as it is.
  if (value === null || typeof value !== 'object' || !('pose' in value && 'hold' in value)) {
    return value;
  }

  const stride = STRIDE.indexOf(value);
  // The pins recorded a frame's hold as `duration`.
  const recorded = Object.fromEntries(
    Object.entries(value).map(([key, inner]) => [
      key === 'hold' && typeof inner === 'number' ? 'duration' : key,
      inner,
    ]),
  );

  if (stride >= 0) {
    return { ...recorded, pose: stride };
  }

  const { pose } = value;

  if (typeof pose === 'string') {
    return { ...recorded, pose: RECORDED_SLOTS[pose] ?? pose };
  }

  const identity = identityOfPose(pose);

  return {
    ...recorded,
    pose:
      identity.kind === kind &&
      !(
        kind === UnitKind.Mafioso &&
        selectorOfPose(UnitKind.Player, identity) >= FIRST_ABSOLUTE_SELECTOR
      )
        ? selectorOfPose(kind, identity)
        : {
            borrowed: {
              sheet: kindNumber(identity.kind),
              pose: recordedPoseName(identity.kind, identity.name),
            },
          },
  };
}

/**
 * The pins recorded a counted stretch as a call after each pass, `repeat`, with the passes less two and
 * the answer. The passes of a stretch are a local count now: this stands in for it, answers from the
 * scripted list when the scenario has one, and records the call it replaces.
 */
function recordedPassCount(count, passes, queues, log) {
  return {
    another() {
      const scripted = queues.repeat;
      const answer = scripted && scripted.length > 0 ? scripted.shift() : count.another();

      log.push(['repeat', JSON.stringify([passes - 2]), JSON.stringify(answer)]);

      return answer;
    },
  };
}

export function traceBehavior({
  preset,
  method,
  slot = 1,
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
  const game = new Game({ randomInteger: random ?? ((limit) => (++draws * 37) % limit) });

  useMode(game, 1);
  game.session.turn = 'first';
  game.session.active.streetId = 1;
  game.playfield.spawner.clearSlots();
  game.playfield.spawner.spawn(game.slots.at(0), game.cast.spawns['player']);
  game.playfield.spawner.spawn(game.slots.at(1), game.cast.spawns[preset]);
  occupy.forEach((other, index) => {
    game.playfield.spawner.spawn(game.slots.at(index + 2), game.cast.spawns[other]);
  });
  game.slots.items[0].x = 100;
  game.slots.items[1].x = 150;
  setup?.(game);

  const services = game.playfield.createServices({
    redrawLives() {},
  });
  const actor = game.units.get(slot);
  const startArtwork = actor.state.standing;

  actor.servicesValue = services;
  const log = [];
  const queues = Object.fromEntries(Object.entries(scripted).map(([k, v]) => [k, [...v]]));
  // What a call records: its name, its arguments and its result, then the result itself.
  const recording = (name, value, receiver) => {
    const isGenerator = value.constructor.name === 'GeneratorFunction';

    return (...args) => {
      if (isGenerator) {
        return value.apply(receiver, args);
      }

      if (UNRECORDED_CALLERS.test(new Error().stack ?? '')) {
        return value.apply(receiver, args);
      }

      if (name === 'countedPasses') {
        return recordedPassCount(value.apply(receiver, args), args[0], queues, log);
      }

      // A resume with no selection that set the action aside asks for the default one, which the pins
      // had ready since the spawn: the calls it makes inside are not steps.
      if (name === 'initialBehavior') {
        return value.apply(actor, args);
      }

      // The scripted answer of the one call that was recorded stood in for all of it, the release too.
      if (name === 'roamFreely' && queues.clearBoundaryModeAndCheckExitBand?.length) {
        return undefined;
      }

      if (
        CYCLE_STEPS.has(name) ||
        (detailed && (INLINED_HELPERS.has(name) || PLUMBING.has(name)))
      ) {
        return value.apply(receiver, args);
      }

      if (name === 'bound') {
        log.push(...recordedStand(args[0]));

        return value.apply(receiver, args);
      }

      const call = { name: RECORDED_NAMES[name] ?? name, args };
      const recordedName = call.name;
      const queue = queues[recordedName];
      const kind = actor.game.roles[actor.state.role].sheet;
      const result = queue && queue.length > 0 ? queue.shift() : value.apply(receiver, args);

      // The distance was recorded in pixels; it is now in world units, two to a pixel.
      const recorded = name === 'horizontalPlayerDistance' ? result / 2 : result;

      log.push([
        recordedName,
        JSON.stringify(
          recordedNames(
            recordedVariants(
              recordedPoses(recordedArguments(name, buttonsAsBytes(call.args), startArtwork), kind),
            ),
          ),
        ),
        JSON.stringify(
          recordedNames(recordedVariants(recordedPoses(buttonsAsBytes(recorded), kind))),
          withoutInterruption,
        ) ?? 'undefined',
      ]);

      return result;
    };
  };

  const proxy = new Proxy(actor, {
    get(target, name, receiver) {
      // Only the player asks for this now; the held guard, which the game no longer has, asked it of an enemy.
      const value =
        Reflect.get(target, name, receiver) ??
        (name === 'commandUnchanged' ? () => false : undefined);

      // The flag is read, not called; the recording keeps the call it replaced (see RECORDED_NAMES).
      if (name === 'tooHeavyToLift') {
        return recording(name, () => value, receiver)();
      }

      if (typeof value !== 'function' || typeof name !== 'string') {
        return value;
      }

      return recording(name, value, receiver);
    },
  });
  const helper = via ? actor[via] : actor;

  if (via) {
    helper.player = proxy;
  }

  // Every scenario that names a start is a reaction to a blow or to dying, which the actor says nothing
  // may interrupt in the first line of its behavior (Combatant.reaction); the script is run bare here.
  if (start) {
    actor.setInterruption(Interruption.ByNothing);
  }

  const generator = script ? script(proxy) : helper[method].call(via ? helper : proxy);
  const steps = [];

  for (let count = 0; count < MAX_YIELDS; count++) {
    const { value, done } = generator.next();
    const state = game.slots.items[slot];
    const player = game.slots.items[0];

    steps.push([
      value,
      recordedSelectorOf(state.selectedPose, state.role),
      state.shownFrame.framesLeft,
      state.actionMode,
      state.y,
      variantNumber(state.standing),
      state.health,
      state.facing,
      state.direction,
      JSON.stringify(recordedIdentity(actor.control.lastSelection?.identity)),
      roleByte(state.role),
      player.health,
      draws,
      log.splice(0),
      ...(detailed ? [wholeRecord(game, slot)] : []),
    ]);

    if (done) {
      break;
    }
  }

  return steps;
}

/**
 * The heart's selection was labelled by the start the pins gave it: they placed it with the default start,
 * which flew it like a purse, and drove its pickup by hand. The game starts a heart only by `Collectable`
 * (nothing else can reach it, docs/evidence/removed-actor-routines.md), and the heart has no other start now, so
 * its label is the one name; the recorded value is the old one.
 */
function recordedIdentity(identity) {
  return identity?.name === 'spawn:Collectable'
    ? { ...identity, name: 'spawn:default' }
    : buttonsRecordedIdentity(identity);
}

/** The arguments of a call as they were recorded: the pose a linked anchor lines up with was the player's pose number. */
/** A selection did not say what may interrupt it when the pins were recorded. */
function withoutInterruption(key, value) {
  if (key === 'behavior' && value && typeof value === 'object' && !('acceptsRequest' in value)) {
    // Every selection that was started said so: a selection that did not react was never one.
    return { acceptsRequest: true };
  }

  // What an update returns was an actor's.
  if (key === 'kind' && value === 'unit') {
    return 'actor';
  }

  return key === 'interruption' ? undefined : value;
}

function recordedArguments(name, args, startArtwork) {
  // The services an update hands over held the control source too; of its functions only the braces were recorded.
  if (args.some((arg) => arg?.leaveRoom)) {
    return args.map((arg) => (arg?.leaveRoom ? { controls: {} } : arg));
  }

  // An action was read from the control source: an object of functions, so only its braces were recorded.
  if (name === 'readSelection') {
    return [{}];
  }

  if (name === 'obey') {
    // The order was a choice of his own among the buttons held.
    return args.map(({ identity }) => identity.buttons ?? maskOfOrder(identity.name));
  }

  if (name === 'face') {
    // The two modes that face the partner were called linked.
    return args.map(
      (mode) => ({ partner: 'linked', 'partner-bearing': 'linked-bearing' })[mode] ?? mode,
    );
  }

  if (name === 'react') {
    // The options (setAside) did not exist when the pins were recorded: the reaction's test saved the action.
    return args.slice(0, 3);
  }

  if (name === 'setAsideAction') {
    // The selection that sets it aside is an argument now; it was a field written beside the call.
    return [];
  }

  if (name === 'beginBehavior') {
    // A started behavior was the one of a selection, which said that it accepted a request.
    return args.map(() => ({ acceptsRequest: true }));
  }

  if (name === 'applyRandomHeightOffsetAndResetMotionPhase') {
    // The phase was read from a value shared by kind; it is the argument now.
    return [];
  }

  if (name === 'chance') {
    return args.map((percent) => 200 - 2 * percent);
  }

  if (name === 'strike') {
    // A hit was a name in a table, with where it makes contact stated beside it.
    return args.map((hit) =>
      recordedAuthoring({ definition: hitName(hit), contactAhead: hit.contactAhead ?? null }),
    );
  }

  if (name === 'launch') {
    return args.map((spawn) => recordedAuthoring(spawn));
  }

  if (name === 'carriedCountLeft') {
    // The pins recorded the stored count; the call now states the passes a reader sees (two more).
    return args.map((passes) => passes - 2);
  }

  if (name === 'changeSize') {
    // The way back to the artwork before a transformation was recorded as the previous one, which the
    // transformation had set to it just before. The transformation now carries that artwork itself and
    // gives it back by name; the traced actors are those the pins started on it.
    return args.map((request) =>
      request.size === startArtwork.size && request.prefer === startArtwork.place
        ? 'previous'
        : request,
    );
  }

  if (name === 'sound') {
    // Its priority and its reason are the game's own.
    return [selectorOfCue(args[0])];
  }

  return name === 'alignPartnerAnchor'
    ? args.map((pose) => localNumber(UnitKind.Player, identityOfPose(pose).name))
    : args;
}

export function traceDigest(steps) {
  return createHash('sha256').update(JSON.stringify(steps)).digest('hex');
}
