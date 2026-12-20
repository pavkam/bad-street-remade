import type { Camera } from './index.js';
import { ok, validateInteger } from '../utils.js';
import {
  CameraTracking,
  isOffscreen,
  PREFILL_COLUMNS,
  StreetColumnUnits,
  streetView,
  validateWorldX,
} from '../geometry.js';

const Follow = { Still: 0, Walk: 1, Run: 2 } as const;

/** Follow the player in whole columns, retaining the phase of a partial scroll. */
export function camera(): Camera {
  let requested = false;
  let held = false;
  let shaken = false;
  let jumpHeight = 0;
  let firstPlayableColumn: number | undefined;
  let follow: Camera['follow'] = Follow.Still;
  const position: Camera = {
    get shaken() {
      return shaken;
    },
    isEntering() {
      return firstPlayableColumn !== undefined;
    },
    worldColumn: 0,
    stepUnits: 0,
    phaseUnits: 0,
    get follow() {
      return follow;
    },
    get view() {
      return streetView(position.worldColumn, position.shaken, jumpHeight);
    },
    atRest() {
      firstPlayableColumn = undefined;
      jumpHeight = 0;
      position.worldColumn = 0;
      position.stepUnits = 0;
      position.phaseUnits = StreetColumnUnits - 1;
      follow = Follow.Still;
    },
    beginPrefill(entryColumn) {
      validateInteger(entryColumn, 'entryColumn', 0, Number.MAX_SAFE_INTEGER - PREFILL_COLUMNS);

      firstPlayableColumn = entryColumn + PREFILL_COLUMNS;
      position.worldColumn = entryColumn;
      position.stepUnits = StreetColumnUnits;
    },
    hasPassedColumn(landmark) {
      validateInteger(landmark, 'landmark');

      return position.worldColumn > landmark;
    },
    followPlayer(playerX, height = 0) {
      validateWorldX(playerX, 'playerX');
      validateInteger(height, 'height');

      jumpHeight = height;

      // A player on the second page of the world is always followed at running speed.
      if (isOffscreen(playerX)) {
        follow = Follow.Run;
      } else if (follow === Follow.Still) {
        follow = playerX >= CameraTracking.walk ? Follow.Walk : Follow.Still;
      } else if (follow === Follow.Walk) {
        if (playerX >= CameraTracking.run) {
          follow = Follow.Run;
        } else if (playerX < CameraTracking.walk - CameraTracking.release) {
          follow = Follow.Still;
        }
      } else if (playerX < CameraTracking.run - CameraTracking.release) {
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

      if (firstPlayableColumn !== undefined && position.worldColumn >= firstPlayableColumn) {
        firstPlayableColumn = undefined;
      }

      return distance;
    },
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
    async shake(show) {
      if (typeof show !== 'function') {
        throw new TypeError('show must be a function');
      }

      if (!requested) {
        return;
      }

      requested = false;
      shaken = true;

      try {
        await show();
      } finally {
        shaken = false;
      }
    },
    cancelShake() {
      requested = false;
    },
  };

  return position;
}
