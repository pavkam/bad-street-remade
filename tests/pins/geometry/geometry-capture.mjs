import { RECORDED_INTERACTIONS } from '../../adapters/recorded/hit-numbers.mjs';
// Serves geometry.json: entity geometry, movement and render geometry decisions, mapped through adapters/recorded-entity.mjs.
import { trackHitResponse } from '../../adapters/recorded/dos-hit-response.mjs';
import { projectedFromPixels } from '../../adapters/recorded/projected.mjs';
import {
  firstBandOf,
  PROP_ANCHOR_ABOVE_OWNER,
  recordedFirstBand,
} from '../../adapters/recorded/first-band.mjs';
import {
  recordedInteractionFar,
  recordedInteractionNear,
} from '../../adapters/recorded/recorded-interaction.mjs';
import { poseOfRecordedFrame, setRecordedFrames } from '../../adapters/recorded/recorded-poses.mjs';
import { createHash } from 'node:crypto';
import { setRecordedHeightFrame } from '../../adapters/recorded/recorded-height.mjs';
import { Game } from '../../../dist/game/game.js';
import { SIZE_MEASURES } from '../../../dist/units/unit-size.js';
import { edgeOwnerState, FULL_CELLS, ownerCell } from '../asset-allocation/owner-cells.mjs';
import {
  recordedEntity,
  setRecorded,
  setRecordedFrameDuration,
  setRecordedMotion,
  trackStoppedHeading,
} from '../../adapters/recorded/recorded-entity.mjs';
import { recordedLane, variantAt } from '../../adapters/recorded/recorded-variants.mjs';
import { FLOOR_ROW } from '../../../dist/streets/landmarks.js';
import { boundaryResponseHeldOf, responseCountOf } from '../../adapters/session-probe.mjs';

// Records the results of entity geometry, movement and render-geometry decisions over a fixed
// pseudo-random sequence of entity states, so they can be restated in game units unchanged.
const INTERACTIONS = 29;
const FRAME_COUNT = 142;

function lcg(seed) {
  let state = seed >>> 0;

  return (limit) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

    return Math.floor((state / 2 ** 32) * limit);
  };
}

function pick(random, values) {
  return values[random(values.length)];
}

function frame(random) {
  return random(8) === 0 ? 255 : random(FRAME_COUNT);
}

/**
 * The idle bytes (128 and up) this capture drew for an entity's motion phase. The game holds every
 * idle motion as undefined, which the recorded form reads as 255, but the recorded run kept the byte
 * it was given while the actor stood still, so the capture reports it again until the entity moves.
 */
const IDLE_BYTES = new WeakMap();

function drawMotionPhase(actor, random) {
  const byte = pick(random, [0, 1, 5, 127, 128, 255, random(256)]);

  setRecorded(actor, 'motionPhase', byte);

  if (byte >= 128) {
    IDLE_BYTES.set(actor, byte);
  } else {
    IDLE_BYTES.delete(actor);
  }
}

function recordedWithIdleByte(actor) {
  const recorded = recordedEntity(actor);

  return recorded.motionPhase === 255 && IDLE_BYTES.has(actor)
    ? { ...recorded, motionPhase: IDLE_BYTES.get(actor) }
    : recorded;
}

function randomizeEntities(game, random) {
  const slots = game.slots;

  slots.unitsMovedSincePicture = random(2) === 1;
  // The player stands in the first slot; the draw stays so every other fed value is as it was recorded.
  random(5);
  slots.playerAnchorAtSnapshot = pick(random, [0, 24]);
  // The pin gives the original's four lane baselines random values; a variant's ground row is then
  // the baseline of its recorded lane a band lower (the game's variants hang a set height above the street line).
  const laneBaselines = [random(256), random(256), random(256), random(256)];

  slots.groundRowOf = (standing) =>
    SIZE_MEASURES[standing.size].hangsAbove === undefined
      ? FLOOR_ROW
      : (laneBaselines[recordedLane(standing)] + PROP_ANCHOR_ABOVE_OWNER) & 255;

  for (const actor of slots.items) {
    setRecorded(actor, 'role', random(4) === 0 ? 255 : random(20));
    actor.x = pick(random, [
      0,
      1,
      23,
      24,
      255,
      256,
      291,
      292,
      335,
      336,
      364,
      365,
      389,
      390,
      431,
      432,
      511,
      random(512),
      random(512),
    ]);
    actor.motion.fraction = random(256);
    actor.y = pick(random, [0, 41, 235, 236, random(256)]);
    actor.seen.projectedX = projectedFromPixels(
      pick(random, [0, 1, 63, 64, 190, 191, 192, 255, random(256)]),
    );
    actor.seen.groundRow = random(256);
    actor.seen.height = random(256);
    const geometry = frame(random);

    setRecordedFrames(actor, { geometry, rendered: frame(random) });
    actor.seen.facing = random(2);
    actor.facing = random(2);
    actor.standing = variantAt(random(10), actor.role);
    setRecordedHeightFrame(actor, pick(random, [0, 3, 12, 36, random(40)]));

    // The floor line is the player's own and the readers compute it from the artwork and the row
    // (docs/evidence/removed-actor-routines.md): an actor on it stands on the floor row.
    if (actor.onFloorRow) {
      actor.y = FLOOR_ROW;
    }

    drawMotionPhase(actor, random);
    const rate = random(3000);

    setRecordedMotion(actor, rate, random(2) === 1);
    // A frame's duration is set together with its copy and only counts down from there, so the
    // copy equals the duration (the frame's first update) or is above it. The motion step reads
    // only whether they are equal, and a duration of 0 moves nothing either way, so 0 is drawn
    // equal and an unequal copy is the duration plus one.
    const duration = random(20);
    const firstUpdate = random(2) === 1;

    setRecordedFrameDuration(
      actor,
      duration,
      firstUpdate || duration === 0 ? duration : duration + 1,
    );
    setRecorded(actor, 'horizontalDelta', pick(random, [0, 0, 1, 127, 128, 200, 254, 255]));
    // Every writer of the mode (in the game and in the original) stores 0, 1 or 2.
    actor.boundaryMode = pick(random, [0, 1, 2]);
    setRecorded(actor, 'boundaryState', pick(random, [0, 1, 255]));
    actor.blow.strikerAnchorX = random(256);
    actor.actionMode = random(3);
    actor.actionLockTicks = random(2);
    setRecorded(actor, 'direction', random(2) ? 255 : 0);
  }

  // Every one of the original 26 cells draws its values, so the random stream is unchanged.
  for (let cell = 0; cell < FULL_CELLS; cell++) {
    const owner = random(3) === 0 ? 255 : random(5);

    pick(random, [0, 24, 48, 72]);
    const record = ownerCell(game, cell);

    if (record) {
      // 255 was the original's "no owner" byte.
      record.owner = owner === 255 ? undefined : owner;
      record.savedOwner = record.owner;
    }
  }
}

function state(game) {
  const { slots } = game;

  return JSON.stringify([
    slots.items.map(recordedWithIdleByte),
    Number(slots.unitsMovedSincePicture),
    recordedInteractionNear(slots),
    recordedInteractionFar(slots),
    slots.playerAnchorAtSnapshot,
    edgeOwnerState(game),
    recordedFirstBand(firstBandOf(game).worldX).firstBandX,
    firstBandOf(game).y,
    Number(recordedFirstBand(firstBandOf(game).worldX).firstBandPastPage),
    responseCountOf(game),
    boundaryResponseHeldOf(game),
  ]);
}

const ACTIONS = {
  horizontalOverlap: (game, random) =>
    game.combat.reach.reachesAcross(
      game.slots.at(random(5)),
      game.slots.at(random(5)),
      RECORDED_INTERACTIONS[random(INTERACTIONS)],
    ),
  verticalOverlap: (game, random) =>
    game.combat.reach.reachesInHeight(
      game.slots.at(random(5)),
      game.slots.at(random(5)),
      RECORDED_INTERACTIONS[random(INTERACTIONS)],
    ),
  nearAnchor: (game, random) =>
    game.playfield.geometry.measureNearAnchor(
      game.slots.at(random(5)),
      poseOfRecordedFrame(frame(random)),
    ),
  farAnchor: (game, random) =>
    game.playfield.geometry.measureFarAnchor(
      game.slots.at(random(5)),
      poseOfRecordedFrame(frame(random)),
    ),
  frameFromHeight: (game, random) =>
    game.playfield.geometry.updateFloorStanding(game.slots.at(random(5))),
  scrollLeft: (game, random) => game.playfield.motion.scrollUnitsLeft(random(60)),
  advanceMotion: (game) => game.playfield.motion.advanceHorizontalMotionAndFacing(),
  snapshotGeometry: (game) => game.playfield.motion.snapshotGeometryAndFacing(),
  projectPositions: (game) => game.playfield.motion.projectPositions(),
  renderGeometry: (game) => game.playfield.motion.update(),
};

/** Hit extents of the frame an interaction would test, facing right with the actor at the origin. */
function extents(game) {
  const table = {};

  for (const candidateFrame of [0, 13, 26, 127, 128, 129, 141, 255]) {
    const actor = game.slots.items[0];
    const candidate = game.slots.items[1];

    actor.seen.facing = 0;
    actor.seen.projectedX = 0;
    setRecordedFrames(actor, { geometry: 0 });
    candidate.seen.facing = 0;
    candidate.seen.projectedX = 0;
    setRecordedFrames(candidate, { geometry: candidateFrame });
    const horizontal = game.combat.reach.reachesAcross(
      game.slots.at(0),
      game.slots.at(1),
      RECORDED_INTERACTIONS[0],
    );

    actor.seen.groundRow = 100;
    candidate.seen.groundRow = 200;
    const edges = [];

    for (let height = 0; height < 256; height++) {
      actor.seen.groundRow = height;

      if (
        game.combat.reach.reachesInHeight(
          game.slots.at(0),
          game.slots.at(1),
          RECORDED_INTERACTIONS[0],
        )
      ) {
        edges.push(height);
      }
    }

    table[candidateFrame] = {
      horizontal,
      near: recordedInteractionNear(game.slots),
      far: recordedInteractionFar(game.slots),
      vertical: edges.length === 0 ? [] : [edges[0], edges[edges.length - 1], edges.length],
    };
  }

  return table;
}

export function captureGeometry() {
  const game = new Game({ randomInteger: () => 0 });

  trackHitResponse(game);
  trackStoppedHeading(game.playfield.motion);
  const random = lcg(223);
  const chains = Object.fromEntries(
    Object.keys(ACTIONS).map((name) => [name, createHash('sha256')]),
  );
  const names = Object.keys(ACTIONS);
  const calls = Object.fromEntries(names.map((name) => [name, 0]));

  for (let round = 0; round < 40000; round++) {
    randomizeEntities(game, random);
    const name = names[round % names.length];
    let result;

    try {
      result = ACTIONS[name](game, random);
    } catch (error) {
      result = String(error);
    }

    chains[name].update(JSON.stringify([result, state(game)]));
    calls[name]++;
  }

  return {
    extents: extents(game),
    calls,
    chains: Object.fromEntries(names.map((name) => [name, chains[name].digest('hex')])),
  };
}
