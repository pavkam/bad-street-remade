// Exhaustive comparison of the original's byte-wise hit tests (written out here in screen pixels and
// bytes) with the game's signed world-unit form (#654 item 5, #701), and of the jump-momentum arc.
// Not a game test: it takes a few minutes. Run after `npm run build`:  node tools/proofs/hit-extents.mjs
// The same oracle runs against the real EntityGeometry in tests/hit-extents.test.mjs on a reduced domain.
import { actorPoses } from '../../dist/game/actors/sheets.js';
import { UNINITIALIZED_POSE_GEOMETRY } from '../../dist/game/entities/geometry.js';
import { FAMILIES } from '../../dist/game/actors/families.js';
import { interactionsOf } from '../../dist/game/actors/family-tables.js';

const poses = [UNINITIALIZED_POSE_GEOMETRY];

for (const sheet of Object.values(actorPoses)) {
  poses.push(...Object.values(sheet.poses));
}

const distinct = (list, key) => [...new Map(list.map((item) => [key(item), item])).values()];
const hits = Object.values(interactionsOf(FAMILIES));
const BYTE = 255;
const WORLD = 512;
const MARGIN_UNITS = 128;
const mod = (value, modulus) => ((value % modulus) + modulus) % modulus;
const worldCoordinate = (value) => mod(value, WORLD);
const wrapRows = (value) => mod(value, 256);
const asByte = (units) => (units / 2) & BYTE;

// ---- Horizontal: every reach, every hurt span, both facings, every position of both actors ----
// The oracle is the original's: pixels in a byte, a margin of 64, every sum wrapped at 256.
function byteExtent(x, mirrored, anchor, near, far) {
  let origin = (x + 64) & BYTE;

  if (mirrored) {
    origin = (origin + anchor) & BYTE;

    return [(origin - far) & BYTE, (origin - near) & BYTE];
  }

  return [(origin + near) & BYTE, (origin + far) & BYTE];
}

// The game's form (entities/geometry.ts horizontalExtent): signed world units, wrapped at the world.
function unitExtent(x, mirrored, anchor, near, far) {
  let origin = worldCoordinate(x + MARGIN_UNITS);

  if (mirrored) {
    origin = worldCoordinate(origin + anchor);

    return [worldCoordinate(origin - far), worldCoordinate(origin - near)];
  }

  return [worldCoordinate(origin + near), worldCoordinate(origin + far)];
}

const reaches = distinct(hits, (hit) => `${hit.near},${hit.far}`);
const bodies = distinct(poses, (pose) => [pose.anchor, pose.hurt.near, pose.hurt.far].join());
const anchors = [...new Set(poses.map((pose) => pose.anchor))];
const horizontal = { cases: 0, differ: 0 };

for (const hit of reaches) {
  for (const reachMirrored of [false, true]) {
    for (const reachAnchor of reachMirrored ? anchors : [0]) {
      for (const body of bodies) {
        for (const bodyMirrored of [false, true]) {
          for (let ax = 0; ax < 256; ax++) {
            // The byte arithmetic of the original (its hit table held the reach as a pixel byte).
            const [oldLow, oldHigh] = byteExtent(
              ax,
              reachMirrored,
              reachAnchor,
              asByte(hit.near),
              asByte(hit.far),
            );
            const [newLow, newHigh] = unitExtent(
              2 * ax,
              reachMirrored,
              2 * reachAnchor,
              hit.near,
              hit.far,
            );

            for (let tx = 0; tx < 256; tx++) {
              const [hurtLow, hurtHigh] = byteExtent(
                tx,
                bodyMirrored,
                body.anchor,
                body.hurt.near,
                body.hurt.far,
              );
              const [unitLow, unitHigh] = unitExtent(
                2 * tx,
                bodyMirrored,
                2 * body.anchor,
                2 * body.hurt.near,
                2 * body.hurt.far,
              );
              const was =
                (tx < ax ? hurtHigh : hurtLow) >= oldLow &&
                (tx < ax ? hurtHigh : hurtLow) < oldHigh;
              const now =
                (tx < ax ? unitHigh : unitLow) >= newLow &&
                (tx < ax ? unitHigh : unitLow) < newHigh;

              horizontal.cases++;
              horizontal.differ += was !== now;
            }
          }
        }
      }
    }
  }
}

// ---- Vertical: every height, every hurt box, every ground row of both actors ----
const heights = distinct(hits, (hit) => `${hit.height},${hit.heightBottom}`);
const boxes = distinct(poses, (pose) => `${pose.hurt.floor},${pose.hurt.ceiling}`);
const vertical = {
  cases: 0,
  differ: 0,
  rangeHits: heights.filter((hit) => hit.height !== hit.heightBottom).length,
};

for (const { hurt } of boxes) {
  const floorUnits = wrapRows(2 * hurt.floor);
  const ceilingUnits = wrapRows(2 * hurt.ceiling);

  for (const hit of heights) {
    for (let ground = 0; ground < 256; ground++) {
      const lowEdge = wrapRows(ground - floorUnits);
      const highEdge = wrapRows(ground - ceilingUnits - (ground >= floorUnits ? 1 : 0));

      for (let attacker = 0; attacker < 256; attacker++) {
        // Old: a pixel byte, doubled; new: signed world units, wrapped where the sum is made.
        const oldTop = wrapRows(wrapRows(2 * asByte(hit.height)) + attacker);
        const oldBottom = wrapRows(wrapRows(2 * asByte(hit.heightBottom)) + attacker);
        const top = wrapRows(hit.height + attacker);
        const bottom = wrapRows(hit.heightBottom + attacker);
        const test = (high, low) =>
          high <= low ? low >= highEdge && high <= lowEdge : high <= lowEdge || low >= highEdge;

        vertical.cases++;
        vertical.differ += test(oldTop, oldBottom) !== test(top, bottom);
      }
    }
  }
}

// ---- Jump momentum: the arc chosen for every momentum the player can hold before a jump ----
const arc = (momentum, step, longFrom, cap) => {
  const after = Math.min(momentum + step, cap);

  return after < longFrom ? 'lowTuck' : after < cap ? 'highRaised' : 'lowRaised';
};
const momentum = { otherCapsDiffer: {} };

for (const cap of [250, 254, 256, 260]) {
  momentum.otherCapsDiffer[cap] = Array.from({ length: 256 }, (_, value) => value).filter(
    (value) => arc(value, 65, 195, cap) !== arc(value, 65, 195, 255),
  ).length;
}

console.log(JSON.stringify({ horizontal, vertical, momentum }, null, 2));
