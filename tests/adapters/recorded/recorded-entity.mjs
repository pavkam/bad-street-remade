import { unitSpawns } from '../shipped.mjs'; // Test adapter: entity records hold signed game units, the fixtures were recorded from the original
// byte form. These helpers convert a record, or one field, between the two so expectations never
// change. Each migrated field adds its pair here.
import { recordedInteractionFar, recordedInteractionNear } from './recorded-interaction.mjs';
import { pixelsFromProjected } from './projected.mjs';
import { recordedFrame, recordedSelectorOf } from './recorded-poses.mjs';
import { variantNumber, variantAt as variantOf } from './recorded-variants.mjs';
import {
  kindNumber,
  kindOfNumber,
  presetNumber,
  presetOfNumber,
  RECORDED_KINDS,
} from './kind-numbers.mjs';
import { recordedHeightFrame } from './recorded-height.mjs';
import { lastHeightPhase } from './last-height-phase.mjs';
import { recordedJumpMomentum } from './jump-momentum.mjs';

export { recordedJumpMomentum };
import { selectorOfCue } from './cue-numbers.mjs';
import { RECORDED_HIT_VALUES } from './hit-numbers.mjs';
import { recordedHit } from '../shipped-hits.mjs';

/** The number the recordings hold for the spawn an actor came by. */
export function spawnNumber(spawn) {
  return presetNumber(Object.keys(unitSpawns).find((name) => unitSpawns[name] === spawn));
}

const ORIGINAL_HITS = RECORDED_HIT_VALUES;
const LINKED_STATE_BYTES = { released: 0, idle: 1, active: 254, selected: 255 };
const LINKED_STATE_NAMES = { 0: 'released', 1: 'idle', 254: 'active', 255: 'selected' };
const BOUNDARY_SIDE_BYTES = { undefined: 0, left: 1, right: 255 };
const BOUNDARY_SIDE_NAMES = { 0: undefined, 1: 'left', 255: 'right' };

// A table lookup that fails on a name it does not hold: an unknown state, side or hit would
// otherwise be recorded as undefined or -1 and still hash as a value.
function lookup(table, name, what) {
  if (!Object.hasOwn(table, name)) {
    throw new RangeError(`The recorded ${what} has no entry for ${String(name)}`);
  }

  return table[name];
}

// Two records of a hit are the same when they reach and do the same, so a struck hit is found by value.
function recordedHitIndex(hit) {
  const keyOf = (one) => JSON.stringify(recordedHit(one));
  const key = keyOf(hit);
  const index = ORIGINAL_HITS.findIndex((original) => keyOf(original) === key);

  if (index < 0) {
    throw new RangeError("The hit is not one of the built-in families' hits");
  }

  return index;
}

const STOPPED_HEADING = Symbol('the heading a recording gave an actor that is not moving');

const TO_BYTE = {
  assetVariant: variantNumber,
  previousAssetVariant: variantNumber,
  // The side an opponent left through while off screen: 0 unset, 1 left, 255 right.
  boundaryState: (side) => lookup(BOUNDARY_SIDE_BYTES, side, 'boundary side'),
  // The original held one byte: 0 to 127 moved the actor (127 for good), 128 and up held it still.
  motionPhase: (phase) => (phase === undefined ? 255 : phase === 'continuous' ? 127 : phase),
  // The original marked a free slot with the role byte 255.
  role: (role) => (role === undefined ? 255 : kindNumber(role)),
  // The original numbered the spawn presets; a free slot recorded the first, 0.
  descriptorKind: (spawn) => (spawn === undefined ? 0 : spawnNumber(spawn)),
  // The original marked "no frame yet" with the byte 255.
  // A record that has selected no pose yet was recorded with the byte 255 instead of Resolved (1).
  framePhase: (changed, entity) => (changed ? 0 : entity.selectedPose === undefined ? 255 : 1),
  // A heading is +1 (right) or -1 (left); the original stored 0 and 255.
  direction: (heading) => (heading === -1 ? 255 : 0),
  // The side an attacker struck from, as the heading it was moving in.
  side: (heading) => (heading === -1 ? 255 : 0),
  // A pending horizontal step is a signed byte; the original stored its bits.
  horizontalDelta: (step) => (step < 0 ? step + 256 : step),
  // The original counted a position in screen pixels, a byte; the game counts world units.
  projectedX: pixelsFromProjected,
  // The original marked "the hit set no anchor" with the byte 128.
  linkedAnchorDelta: (shift) => (shift === undefined ? 128 : shift),
  // The original marked "no timer" with the byte 255.
  timeout: (steps) => (steps === undefined ? 255 : steps),
  timeoutTrigger: (timedOut) => (timedOut ? 1 : 0),
  // The original compared the linked state's byte by order: 0, 1, 254, 255.
  linkedState: (state) => lookup(LINKED_STATE_BYTES, state, 'linked state'),
  // The hit that struck the actor was recorded as its index in the hit table, 0 before any. The
  // round trip is not the identity for 0: FROM_BYTE gives the first hit, not 'none', so a record
  // restored from a fixture reads as struck by hit 0 (nothing reads it before a strike sets it).
  // The table is the built-in FAMILIES' in their order; a game with other families is not mapped.
  interactionDescriptor: (hit) => (hit === undefined ? 0 : recordedHitIndex(hit)),
  // The target was recorded as its slot number, 255 for none.
  targetSlot: (target) => (target === undefined ? 255 : target.index),
  // The link was recorded as a slot number (a scalper's count shared the byte; see linkTo).
  linkedSlot: (linked) => linked.index,
};
const FROM_BYTE = {
  // Variant 2 is the speech bubble's picture and a transformed actor's wide one: the role tells which.
  assetVariant: (byte, entity) => variantOf(byte, entity.role),
  previousAssetVariant: (byte, entity) => variantOf(byte, entity.role),
  boundaryState: (byte) => lookup(BOUNDARY_SIDE_NAMES, byte, 'boundary side byte'),
  role: (byte) => (byte === 255 ? undefined : kindOfNumber(byte)),
  descriptorKind: (byte) => unitSpawns[presetOfNumber(byte)],
  framePhase: (byte) => byte === 0,
  motionPhase: (byte) => (byte >= 128 ? undefined : byte === 127 ? 'continuous' : byte),
  direction: (byte) => (byte === 255 ? -1 : 1),
  side: (byte) => (byte === 255 ? -1 : 1),
  horizontalDelta: (byte) => (byte >= 128 ? byte - 256 : byte),
  linkedAnchorDelta: (byte) => (byte === 128 ? undefined : byte),
  timeout: (byte) => (byte === 255 ? undefined : byte),
  timeoutTrigger: (byte) => byte !== 0,
  linkedState: (byte) => lookup(LINKED_STATE_NAMES, byte, 'linked state byte'),
  interactionDescriptor: (index) => ORIGINAL_HITS[index],
};

// Storage that nothing read and that was removed; the fixtures were recorded without it (see
// docs/evidence/removed-actor-routines.md), so the adapter leaves it out of every record it presents.
const REMOVED_FIELDS = [
  // The slot's own number is new; the fixtures never recorded it.
  'index',
  // The prop's line count was one flag on the renderer (adapters/recorded/prop-doubled-lines.mjs).
  'doubledLines',
  // The scalper's count of encounters had no field of its own; it shared the link's byte.
  'linkCount',
  'hadEncounter',
  'actionAuxiliary',
  'actionParameter',
  'actionCounter',
  'callbackParameter',
  'renderMode',
  'workspaceCell',
  // The artwork before a transformation is carried by the transformation's own moves (#1037); the
  // recordings held it as the retained variant, which only a transformation wrote and only its own
  // restore read.
  'untransformedArtwork',
];

// Fields that were renamed: the recorded name and the record's current name.
const RENAMED = {
  side: 'blowDirection',
  geometryFacing: 'committedFacing',
  initialYOrYCopy: 'groundRow',
  descriptorKind: 'spawn',
  assetVariant: 'standing',
  previousAssetVariant: 'previousStanding',
  motionPhase: 'motionUpdatesLeft',
  framePhase: 'poseChanged',
  boundaryState: 'offscreenSide',
  timeout: 'timeoutStepsLeft',
  timeoutTrigger: 'timedOut',
  linkedAnchorDelta: 'anchorShift',
  linkedAnchorX: 'strikerAnchorX',
  interactionDescriptor: 'struckBy',
  targetSlot: 'target',
  linkedSlot: 'partner',
  linkedState: 'holdState',
};

// The flat names that are now a value inside a part of the record: the part and the value's name.
const PART_FIELDS = {
  timeoutStepsLeft: ['timeout', 'stepsLeft'],
  timedOut: ['timeout', 'passed'],
  blowDirection: ['blow', 'direction'],
  struckBy: ['blow', 'by'],
  anchorShift: ['blow', 'anchorShift'],
  strikerAnchorX: ['blow', 'strikerAnchorX'],
  xFraction: ['motion', 'fraction'],
  motionUpdatesLeft: ['motion', 'framesLeft'],
  motionSpeed: ['motion', 'speed'],
  frameDuration: ['shownFrame', 'framesLeft'],
  frameStarted: ['shownFrame', 'justStarted'],
};

// The record's fields in the order the recordings hold them, under the names the record had before
// what was last seen became one value (`seen`).
const FIELD_ORDER = [
  'index',
  'blowDirection',
  'role',
  'timeoutStepsLeft',
  'timedOut',
  'health',
  'direction',
  'horizontalDelta',
  'actionMode',
  'x',
  'y',
  'facing',
  'groundRow',
  'standing',
  'onFloorRow',
  'spawn',
  'xFraction',
  'projectedX',
  'committedPose',
  'committedFacing',
  'shownPose',
  'partner',
  'linkCount',
  'holdState',
  'actionLockTicks',
  'target',
  'boundaryMode',
  'offscreenSide',
  'motionUpdatesLeft',
  'motionHeading',
  'motionRate',
  'selectedPose',
  'poseChanged',
  'frameDuration',
  'frameStarted',
  'previousStanding',
  'struckBy',
  'anchorShift',
  'strikerAnchorX',
  'heightSnapshot',
];

/** The record with what was last seen and the blow spread back into the fields they were before, in their order. */
function flatRecord(entity) {
  if (entity.seen === undefined) {
    return entity;
  }

  const { seen, blow, timeout, motion, shownFrame, ...rest } = entity;
  const flat = {
    ...rest,
    xFraction: motion.fraction,
    motionUpdatesLeft: motion.framesLeft,
    motionSpeed: motion.speed,
    frameDuration: shownFrame.framesLeft,
    frameStarted: shownFrame.justStarted,
    timeoutStepsLeft: timeout.stepsLeft,
    timedOut: timeout.passed,
    blowDirection: blow.direction,
    struckBy: blow.by,
    anchorShift: blow.anchorShift,
    strikerAnchorX: blow.strikerAnchorX,
    groundRow: seen.groundRow,
    projectedX: seen.projectedX,
    committedPose: seen.pose,
    committedFacing: seen.facing,
    heightSnapshot: seen.height,
  };
  const position = (key) => {
    const index = FIELD_ORDER.indexOf(key);

    return index < 0 ? FIELD_ORDER.length : index;
  };

  return Object.fromEntries(
    Object.entries(flat).sort(([left], [right]) => position(left) - position(right)),
  );
}

/** A copy of the record with every migrated field in its recorded byte form and name, in order. */
export function recordedEntity(entity) {
  const copy = {};

  for (const [key, value] of Object.entries(flatRecord(entity))) {
    if (REMOVED_FIELDS.includes(key)) {
      continue;
    }

    if (key === 'motionSpeed') {
      // Written with the countdown it sits beside in the recording (below).
      continue;
    }

    if (key === 'frameStarted') {
      copy.frameDurationCopy = recordedFrameDurationCopy(entity);
      continue;
    }

    if (key === 'onFloorRow') {
      copy.animationFrame = recordedHeightFrame(entity);
      continue;
    }

    if (key === 'selectedPose') {
      copy.frameSelector = recordedSelectorOf(value, entity.role);
      continue;
    }

    if (key === 'shownPose') {
      copy.renderedFrame = recordedFrame(value);
      continue;
    }

    if (key === 'committedPose') {
      copy.geometryFrame = recordedFrame(value);
      continue;
    }

    const field = Object.keys(RENAMED).find((recorded) => RENAMED[recorded] === key) ?? key;

    copy[field] = field in TO_BYTE ? TO_BYTE[field](value, entity) : value;

    if (key === 'motionUpdatesLeft') {
      // One signed speed holds what the original kept as a heading flag and a rate, in that order after
      // the countdown. A stopped actor's heading is kept only by trackStoppedHeading.
      const speed = entity.motion.speed;

      copy.movingLeft = speed < 0 || (speed === 0 && entity[STOPPED_HEADING] === true);
      copy.motionRate = Math.abs(speed);
    }
  }

  return copy;
}

/**
 * The duration copy the original kept beside the duration: equal to it while the frame is on its
 * first update (and for a duration of 0), the duration plus one once it has counted down. The
 * recordings only ever drew those two forms (see docs/evidence/removed-actor-routines.md).
 */
export function recordedFrameDurationCopy(entity) {
  const { justStarted, framesLeft } = entity.shownFrame;

  return justStarted || framesLeft === 0 ? framesLeft : framesLeft + 1;
}

/** Sets the frame's duration and its recorded copy: equal to it, or the duration plus one. */
export function setRecordedFrameDuration(entity, duration, copy) {
  entity.shownFrame.framesLeft = duration;
  entity.shownFrame.justStarted = copy === duration;
}

/**
 * The values all actors of a kind share, under the names the pool held them by (the pool's own
 * fields are listed in `recordedPool` at the place they were declared).
 */
export function legacySharedFields(shared, pool) {
  return {
    jumpMomentum: recordedJumpMomentum(pool),
    linkedCommandBypass: shared.armsKeepSwinging,
    verticalPhase: lastHeightPhase(shared),
    grannyThrowChancePercent: shared.throwChancePercent,
    facingSnapshot: shared.facingSnapshot,
    recovery: shared.recovery,
  };
}

// Where the pool declared the fields that moved to the shared record: after these fields, in this order.
const SHARED_AFTER = {
  timeoutPrescaler: ['jumpMomentum', 'linkedCommandBypass'],
  playerAnchorAtSnapshot: [
    'verticalPhase',
    'grannyThrowChancePercent',
    'facingSnapshot',
    'recovery',
  ],
};

/** The pool's fields in the order the pool declared them, with the shared record's values put back. */
function poolFieldsWithShared(pool, shared) {
  const legacy = legacySharedFields(shared, pool);
  const fields = [];

  for (const [field, value] of Object.entries(pool)) {
    // The recordings count the updates pending as a number (0 or 1) and know the anchor by its old name.
    fields.push(
      field === 'unitsMovedSincePicture'
        ? ['framesPending', Number(value)]
        : [field === 'playerAnchorAtSnapshot' ? 'playerAnchorCorrection' : field, value],
    );

    // The recordings hold the player's slot, which is the first one (docs/evidence/removed-actor-routines.md).
    if (field === 'items') {
      fields.push(['playerEntitySlot', pool.player.index]);
    }

    for (const name of SHARED_AFTER[field] ?? []) {
      if (!(name in pool) && legacy[name] !== undefined) {
        fields.push([name, legacy[name]]);
      }
    }
  }

  return fields;
}

/** A copy of the pool with the migrated pool fields in their recorded byte form. */
export function recordedPool(pool, shared = {}) {
  const recorded = {};

  for (const [field, value] of poolFieldsWithShared(pool, shared)) {
    // The granny's chance was recorded as the threshold a draw of 200 must reach: 200 minus twice
    // the percent. The recordings only hold the starting 200 (no chance); a table threshold of 200
    // or more, which can never be reached, is stored as no chance and does not come back.
    // The original's register for the entity whose script is running; an actor holds its own slot now.
    if (field === 'playerEntitySlot') {
      recorded.currentEntitySlot = 0;
    }

    if (field === 'grannyThrowChancePercent') {
      recorded.rewardThreshold = 200 - 2 * value;
      continue;
    }

    recorded[field] = field === 'linkedCommandBypass' ? Number(value) : value;

    // The original's lane baselines were a table the session filled; the recordings hold it empty.
    if (field === 'linkedCommandBypass') {
      recorded.laneBaselines = [0, 0, 0, 0];
    }

    if (field === 'framesPending') {
      recorded.interactionNear = recordedInteractionNear(pool);
      recorded.interactionFar = recordedInteractionFar(pool);
    }
  }

  return recorded;
}

/** An error message with a free slot's role printed as the original's byte ("kind undefined" was "kind 255"). */
export function recordedError(message) {
  // A kind named in a message was a number in the original ("Kind gorilla-attack has no stance pose" was "Kind 8 ...").
  return (
    message
      // Units were called actors until 2026-12-17.
      .replace(
        'No unit class is registered for unit kind',
        'No actor class is registered for actor kind',
      )
      .replace('holds a unit;', 'holds an actor;')
      .replace(/^The unit (holds|held) no size/, 'The actor $1 no size')
      .replaceAll('actor kind undefined', 'entity kind 255')
      // A fighter's size was read off its artwork once (a place freed in the middle of its script has neither).
      .replace('The actor holds no size', 'The actor holds no artwork')
      // Every class worded a start it does not know like this before `Unit.unknownStart` named the kind too.
      .replace(/^The \S+ has no start named '([^']+)'$/, 'Unsupported initial behavior: $1')
      .replace(/\b([Kk]ind) ([a-z]+(?:-[a-z]+)*)\b/g, (text, word, name) =>
        RECORDED_KINDS.includes(name) ? `${word} ${String(kindNumber(name))}` : text,
      )
  );
}

/** The cue a build holds as playing, as the recordings number it. */
export function recordedCue(cue) {
  return selectorOfCue(cue);
}

/** Makes an actor time out, as the original did by setting its timeout trigger. */
export function triggerTimeout(entity) {
  setRecorded(entity, 'timeoutTrigger', 1);
}

/** Frees an entity slot, as the original did with the role byte 255 and a build holds it now. */
export function freeRecordedSlot(entity) {
  setRecorded(entity, 'role', 255);
}

/** Sets a migrated field on a record from its recorded byte form. */
export function setRecorded(entity, field, byte) {
  const name = RENAMED[field] ?? field;
  const [part, key] = PART_FIELDS[name] ?? [];

  (part === undefined ? entity : entity[part])[key ?? name] = FROM_BYTE[field](byte, entity);
}

/** Sets the motion as the original held it, a rate and a heading flag: one signed speed here. */
export function setRecordedMotion(entity, rate, movingLeft) {
  entity.motion.speed = movingLeft ? -rate : rate;
  // A recording can hold a heading with no rate; only the test keeps it, the game has no use for it
  // (see trackStoppedHeading).
  entity[STOPPED_HEADING] = movingLeft;
}

/**
 * Keeps the heading of an actor that is not moving, which the original held beside its rate: a facing
 * change sets it, and stopping the motion leaves it. The game keeps one signed speed, which has no
 * side at 0, so a test that compares the heading of stopped actors wraps the motion with this.
 */
export function trackStoppedHeading(motion) {
  const setFacing = motion.setFacing.bind(motion);
  const stop = motion.stopHorizontalMotion.bind(motion);

  motion.setFacing = (entity, mirrored) => {
    setFacing(entity, mirrored);
    entity[STOPPED_HEADING] = entity.direction === -1;
  };

  motion.stopHorizontalMotion = (entity) => {
    if (entity.motion.speed !== 0) {
      entity[STOPPED_HEADING] = entity.motion.speed < 0;
    }

    stop(entity);
  };
}
