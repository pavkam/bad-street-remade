import type { Camera, StreetShake } from './index.js';
import { ok, validateInteger } from '../utils.js';
import { PAGE_WIDTH, WORLD_WIDTH } from '../units/world.js';
import { StreetColumnUnits, StreetHeight } from '../geometry.js';

/** How far a shake moves the street and the units down, in world units. */
const SHAKE_UNITS = 4;

// Separate start and stop thresholds prevent flicker near a boundary.
const WALK_FOLLOW_STARTS_AT_X = 190;
const WALK_FOLLOW_STOPS_BELOW_X = 188;
const RUN_FOLLOW_STARTS_AT_X = 205;
const RUN_FOLLOW_STOPS_BELOW_X = 203;

/** The street is drawn one screen's width of columns ahead of the camera. */
export const PREFILL_COLUMNS = 40;

const Follow = { Still: 0, Walk: 1, Run: 2 } as const;

/** Follow the player in whole columns, retaining the phase of a partial scroll. */
export function camera(): Camera {
  let follow: Camera['follow'] = Follow.Still;
  const position: Camera = {
    shaken: false,
    worldColumn: 0,
    stepUnits: 0,
    phaseUnits: 0,
    get follow() {
      return follow;
    },
    get view() {
      return {
        left: (position.worldColumn - PREFILL_COLUMNS) * StreetColumnUnits,
        top: position.shaken ? -SHAKE_UNITS : 0,
        width: PREFILL_COLUMNS * StreetColumnUnits,
        height: StreetHeight,
      };
    },
    atRest() {
      position.worldColumn = 0;
      position.stepUnits = 0;
      position.phaseUnits = StreetColumnUnits - 1;
      follow = Follow.Still;
    },
    beginPrefill(entryColumn) {
      validateInteger(entryColumn, 'entryColumn', 0, Number.MAX_SAFE_INTEGER - PREFILL_COLUMNS);

      position.worldColumn = entryColumn;
      position.stepUnits = StreetColumnUnits;

      return entryColumn + PREFILL_COLUMNS;
    },
    hasPassedColumn(landmark) {
      validateInteger(landmark, 'landmark');

      return position.worldColumn > landmark;
    },
    followPlayer(playerX) {
      validateInteger(playerX, 'playerX', 0, WORLD_WIDTH - 1);

      // A player on the second page of the world is always followed at running speed.
      if (playerX >= PAGE_WIDTH) {
        follow = Follow.Run;
      } else if (follow === Follow.Still) {
        follow = playerX >= WALK_FOLLOW_STARTS_AT_X ? Follow.Walk : Follow.Still;
      } else if (follow === Follow.Walk) {
        if (playerX >= RUN_FOLLOW_STARTS_AT_X) {
          follow = Follow.Run;
        } else if (playerX < WALK_FOLLOW_STOPS_BELOW_X) {
          follow = Follow.Still;
        }
      } else if (playerX < RUN_FOLLOW_STOPS_BELOW_X) {
        follow = Follow.Walk;
      }

      // A camera that follows alternates a full column and rest, whether it walks or runs (the game's
      // step is always nothing or one column).
      position.stepUnits =
        follow !== Follow.Still && position.stepUnits === 0 ? StreetColumnUnits : 0;
    },
    advance() {
      const distance = position.stepUnits;

      ok(
        Number.isInteger(distance) && distance >= 0 && distance <= StreetColumnUnits,
        'Invalid camera step',
      );
      position.phaseUnits -= distance;

      if (position.phaseUnits < 0) {
        position.phaseUnits += StreetColumnUnits;
        position.worldColumn++;
      }

      return distance;
    },
  };

  return position;
}

/** Collect impacts for one picture. A skid releases the edge hold before another impact. */
export function streetShake(): StreetShake {
  let requested = false;
  let held = false;

  return {
    get shakeRequested() {
      return requested;
    },
    get streetEdgeHeld() {
      return held;
    },
    requestShake() {
      requested = true;
    },
    requestShakeAtStreetEdge() {
      if (!held) {
        requested = true;
        held = true;
      }
    },
    holdStreetEdge() {
      held = true;
    },
    releaseStreetEdge() {
      held = false;
    },
    takeShake() {
      const shake = requested;

      requested = false;

      return shake;
    },
    clear() {
      requested = false;
    },
  };
}
