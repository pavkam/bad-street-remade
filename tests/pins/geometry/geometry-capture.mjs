// Serves geometry.json: the reach tests, anchors, floor standing and the movement and projection of the
// playfield over a fixed pseudo-random sequence of slot states, in the game's terms.
import { createHash } from 'node:crypto';
import { hurtExtentOf, reachesAcross, reachesInHeight } from '../../../dist/units/reach.js';
import { game as createGame } from '../../../dist/game/game.js';
import { FAMILIES } from '../../../dist/units/families.js';
import { Facing, UnitDirection } from '../../../dist/units/facing.js';
import { SIZE_MEASURES, standingOf } from '../../../dist/units/unit-size.js';
import { FLOOR_ROW } from '../../../dist/streets/landmarks.js';
import { SHIPPED_HITS } from '../../adapters/shipped-hits.mjs';
import { poolFields, poseName, SHIPPED_POSES, unitRecord } from '../../adapters/unit-record.mjs';

const HITS = Object.entries(SHIPPED_HITS);
const KINDS = [
  ...new Set(
    FAMILIES.flatMap((family) =>
      Object.values(family.kinds ?? {}).map((kind) => kind.role ?? kind),
    ),
  ),
];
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

function randomizeSlots(game, random) {
  const slots = game.slots;

  slots.unitsMovedSincePicture = random(2) === 1;
  slots.playerAnchorAtSnapshot = pick(random, [0, 24]);

  for (const actor of slots.items) {
    actor.role = random(4) === 0 ? undefined : KINDS[random(KINDS.length)];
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
    actor.standing = pick(random, STANDINGS);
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
}

function state(game) {
  const { slots } = game;

  return JSON.stringify([
    slots.items.map(unitRecord),
    poolFields(slots),
    game.response?.streetEdgeHeld,
  ]);
}

const hit = (random) => HITS[random(HITS.length)][1];

const ACTIONS = {
  horizontalOverlap: (game, random) =>
    reachesAcross(game.slots.at(random(5)).seen, game.slots.at(random(5)).seen, hit(random)),
  verticalOverlap: (game, random) =>
    reachesInHeight(game.slots.at(random(5)).seen, game.slots.at(random(5)).seen, hit(random)),
  nearAnchor: (game, random) =>
    game.playfield.geometry.measureNearAnchor(game.slots.at(random(5)), pose(random)),
  farAnchor: (game, random) =>
    game.playfield.geometry.measureFarAnchor(game.slots.at(random(5)), pose(random)),
  floorStanding: (game, random) =>
    game.playfield.geometry.updateFloorStanding(game.slots.at(random(5))),
  scrollLeft: (game, random) => game.playfield.motion.scrollUnitsLeft(random(60)),
  advanceMotion: (game) => game.playfield.motion.advanceHorizontalMotionAndFacing(),
  snapshotGeometry: (game) => game.playfield.motion.snapshotGeometryAndFacing(),
  projectPositions: (game) => game.playfield.motion.projectPositions(),
  update: (game) => game.playfield.motion.update(),
};

/** The hurt extent and the heights the first hit reaches, for eight poses of the candidate, both at the origin facing right. */
function extents(game) {
  const table = {};
  const [, first] = HITS[0];

  for (const index of [0, 13, 26, 60, 90, 100, 120, SHIPPED_POSES.length - 1]) {
    const candidatePose = SHIPPED_POSES[index];
    const actor = game.slots.items[0];
    const candidate = game.slots.items[1];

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
    randomizeSlots(game, random);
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
