// Serves geometry.json: the reach tests, anchors, floor standing and the movement and projection of the
// playfield over a fixed pseudo-random sequence of streets, in the game's terms.
import { unitMotion } from '../../../dist/playfield/motion.js';
import { createHash } from 'node:crypto';
import { hurtExtentOf, reachesAcross, reachesInHeight } from '../../../dist/playfield/combat.js';
import { game as createGame } from '../../../dist/game/game.js';
import { Facing, UnitDirection } from '../../../dist/units/facing.js';
import { SIZE_MEASURES, standingOf } from '../../../dist/units/unit-size.js';
import {
  measureFarAnchor,
  measureNearAnchor,
  updateFloorStanding,
} from '../../../dist/units/geometry.js';
import { FLOOR_ROW } from '../../../dist/geometry.js';
import { SHIPPED_HITS } from '../../adapters/shipped-hits.mjs';
import { poolFields, poseName, SHIPPED_POSES, unitRecord } from '../../adapters/unit-record.mjs';
import { emptyStreet, standIn } from '../../adapters/street-units.mjs';
import { GameParameters } from '../../../dist/parameters.js';
import { newUnitState } from '../../../dist/units/state.js';
import { UnitKind } from '../../adapters/recorded/kinds.mjs';

const HITS = Object.entries(SHIPPED_HITS);
/** Every shipped kind but the player's: what the others in a street can be. */
const OTHER_KINDS = Object.values(UnitKind).filter((kind) => kind !== UnitKind.Player);
const STANDINGS = Object.entries(SIZE_MEASURES)
  .filter(([size]) => !size.startsWith('recorded-'))
  .flatMap(([size, { places }]) =>
    places === 1 ? [standingOf(size, 0), standingOf(size, 1)] : [standingOf(size)],
  );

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

/** A pose of the shipped sheets, or none an eighth of the time. */
function pose(random) {
  return random(8) === 0 ? undefined : SHIPPED_POSES[random(SHIPPED_POSES.length)];
}

/**
 * A new street: the player and as many others as a street holds, each of a random kind, holding a random
 * standing, with random values in everything the geometry reads. One in four of them has left again: it
 * keeps its record, without a role or a standing. Gives the records of all of them, the player's first.
 */
function randomStreet(game, random) {
  const { units } = game.playfield;

  emptyStreet(game);
  units.unitsMovedSincePicture = random(2) === 1;
  units.playerAnchorAtSnapshot = pick(random, [0, 24]);
  const records = [];

  for (let arrival = 0; arrival <= GameParameters.street.mostOthers; arrival++) {
    const kind = arrival === 0 ? UnitKind.Player : OTHER_KINDS[random(OTHER_KINDS.length)];
    const { state: actor } = standIn(game, pick(random, STANDINGS), kind);

    records.push(actor);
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
    actor.seen.projectedX = pick(random, [0, 2, 126, 128, 380, 382, 384, 510, 2 * random(256)]);
    actor.seen.groundRow = random(256);
    actor.seen.height = random(256);
    actor.seen.pose = pose(random);
    actor.shownPose = pose(random);
    actor.seen.facing = pick(random, [Facing.Right, Facing.Left]);
    actor.facing = pick(random, [Facing.Right, Facing.Left]);
    // Only the player stands on the floor line, at the floor row.
    actor.onFloorRow = actor.standing.size === 'player' && random(2) === 1;

    if (actor.onFloorRow) {
      actor.y = FLOOR_ROW;
    }

    actor.motion.framesLeft = pick(random, [0, 1, 5, 'continuous', undefined, random(127)]);
    actor.motion.speed = random(3000) * pick(random, [1, -1]);
    actor.shownFrame.framesLeft = random(20);
    actor.shownFrame.justStarted = random(2) === 1;
    actor.horizontalDelta = pick(random, [0, 0, 1, 127, -128, -56, -2, -1]);
    actor.boundaryMode = pick(random, [0, 1, 2]);
    actor.offscreenSide = pick(random, [undefined, 'left', 'right']);
    actor.blow.strikerAnchorX = random(256);
    actor.actionMode = random(3);
    actor.actionLockTicks = random(2);
    actor.direction = pick(random, [UnitDirection.Left, UnitDirection.Right]);
  }

  for (const actor of records) {
    if (random(4) === 0) {
      units.leave(actor);
    }
  }

  return records;
}

/** How a record of the round names another: the player, or one of the others by its arrival. */
const nameAmong = (records) => (other) =>
  other === records[0] ? 'player' : `other ${String(records.indexOf(other))}`;

function state(game, records) {
  const name = nameAmong(records);

  return JSON.stringify([
    records.map((record) => unitRecord(record, name)),
    poolFields(game.playfield.units),
    game.playfield.camera?.streetEdgeHeld,
  ]);
}

const hit = (random) => HITS[random(HITS.length)][1];

/**
 * One of the round's records that is still in the street, for what measures a unit by its size; the
 * player's record when nobody is, which then says that it holds no size.
 */
function pickPresent(random, records) {
  const present = records.filter(({ role }) => role !== undefined);

  return present.length === 0 ? records[0] : pick(random, present);
}

/**
 * What each action does with the game and the round's records. The reach reads what was last seen of
 * any of them, in the street or gone.
 */
const ACTIONS = {
  horizontalOverlap: (game, random, records) =>
    reachesAcross(pick(random, records).seen, pick(random, records).seen, hit(random)),
  verticalOverlap: (game, random, records) =>
    reachesInHeight(pick(random, records).seen, pick(random, records).seen, hit(random)),
  nearAnchor: (game, random, records) =>
    measureNearAnchor(pickPresent(random, records), pose(random)),
  farAnchor: (game, random, records) =>
    measureFarAnchor(pickPresent(random, records), pose(random)),
  floorStanding: (game, random, records) => updateFloorStanding(pickPresent(random, records)),
  scrollLeft: (game, random) =>
    unitMotion(game.playfield.units, game.playfield.camera).scrollUnitsLeft(random(60)),
  advanceMotion: (game) =>
    unitMotion(game.playfield.units, game.playfield.camera).advanceHorizontalMotionAndFacing(),
  snapshotGeometry: (game) =>
    unitMotion(game.playfield.units, game.playfield.camera).snapshotGeometryAndFacing(),
  projectPositions: (game) =>
    unitMotion(game.playfield.units, game.playfield.camera).projectPositions(),
  update: (game) => unitMotion(game.playfield.units, game.playfield.camera).update(),
};

/** The hurt extent and the heights the first hit reaches, for eight poses of the candidate, both at the origin facing right. */
function extents() {
  const table = {};
  const [, first] = HITS[0];
  // Two records of their own: the reach reads what is seen of each, and nothing else.
  const actor = newUnitState(undefined);
  const candidate = newUnitState(undefined);

  for (const index of [0, 13, 26, 60, 90, 100, 120, SHIPPED_POSES.length - 1]) {
    const candidatePose = SHIPPED_POSES[index];

    actor.seen.facing = Facing.Right;
    actor.seen.projectedX = 0;
    actor.seen.pose = SHIPPED_POSES[0];
    candidate.seen.facing = Facing.Right;
    candidate.seen.projectedX = 0;
    candidate.seen.pose = candidatePose;
    const horizontal = reachesAcross(actor.seen, candidate.seen, first);
    const { low, high } = hurtExtentOf(candidate.seen);

    candidate.seen.groundRow = 200;
    const edges = [];

    for (let height = 0; height < 256; height++) {
      actor.seen.groundRow = height;

      if (reachesInHeight(actor.seen, candidate.seen, first)) {
        edges.push(height);
      }
    }

    table[poseName(candidatePose)] = {
      horizontal,
      hurt: [low, high],
      vertical: edges.length === 0 ? [] : [edges[0], edges[edges.length - 1], edges.length],
    };
  }

  return table;
}

export function captureGeometry() {
  const game = createGame({ randomInteger: () => 0 });
  const random = lcg(223);
  const names = Object.keys(ACTIONS);
  const chains = Object.fromEntries(names.map((name) => [name, createHash('sha256')]));
  const calls = Object.fromEntries(names.map((name) => [name, 0]));

  for (let round = 0; round < 40000; round++) {
    const records = randomStreet(game, random);
    const name = names[round % names.length];
    let result;

    try {
      result = ACTIONS[name](game, random, records);
    } catch (error) {
      result = String(error);
    }

    chains[name].update(JSON.stringify([result, state(game, records)]));
    calls[name]++;
  }

  return {
    extents: extents(),
    calls,
    chains: Object.fromEntries(names.map((name) => [name, chains[name].digest('hex')])),
  };
}
