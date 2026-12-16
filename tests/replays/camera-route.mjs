import { createHash } from 'node:crypto';
import { digest } from '../../tools/reference/observations/projection.mjs';

// These are the reachable opening/saved entries, not every padded table index.
export const checkpointCounts = [2, 2, 3, 3, 3, 2, 2, 3, 3, 3];

// The original player scroll-request routine retains the previous request across these crossings.
export const scrollPlayerPositions = [
  189, 190, 190, 204, 205, 205, 203, 202, 188, 187, 256, 189, 187,
];

export function cameraInput(frame) {
  switch (frame) {
    case 41:
      return { step: 1 };
    case 49:
      return { step: 2 };
    case 53:
      return { pause: true };
    case 56:
      return { pause: false, impact: true };
    case 60:
      return { step: 8 };
    default:
      return {};
  }
}

// After the 40-frame entry, request single-pixel movement all the way to the end.
export function singlePixelCameraInput(frame) {
  return frame === 41 ? { step: 1 } : {};
}

// Each digest starts at the previous breakpoint. Include all presented frames,
// including the extra, displaced display during a hit before the final restoration.
export function cameraRecording() {
  const display = digest();
  const motion = digest();
  let firstTick;
  let nextFrame = 1;
  let playfield = [];
  let presented = 0;
  let held = 0;
  let firstHold;
  const segments = [];
  const boundaries = new Set([8, 16, 24, 32, 40, 48, 52, 55, 56, 59]);

  return {
    segments,
    display(bytes, tick) {
      firstTick ??= tick;

      // Without pictures (the rules check) only the presentation is counted.
      if (bytes && (nextFrame === 40 || nextFrame === 56)) {
        // The completed opening crop, then the displaced and restored impact views.
        playfield.push(
          createHash('sha256')
            .update(bytes.subarray(32 * 320 * 4))
            .digest('base64'),
        );
      }

      if (bytes) {
        display.event(tick - firstTick);
        display.bytes(bytes);
      }

      presented++;
    },
    frame(frame, tick, column, phase, gate, step) {
      nextFrame = frame + 1;
      const elapsedTicks = tick - firstTick;

      motion.event([elapsedTicks, column, phase, gate, step]);

      if (gate === 'end') {
        firstHold ??= { frame, elapsedTicks, column };
        held++;
      }

      const finished = held === 3;

      if (boundaries.has(frame) || (frame >= 60 && frame % 32 === 0) || finished) {
        segments.push({
          frame,
          elapsedTicks,
          column,
          phase,
          gate,
          step,
          presented,
          viewport: display.finish(),
          motion: motion.finish(),
          ...(playfield.length ? { playfield } : {}),
        });
        presented = 0;
        playfield = [];
      }

      return finished;
    },
    get firstHold() {
      return firstHold;
    },
  };
}
