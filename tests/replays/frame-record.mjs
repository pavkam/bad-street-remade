import { createHash } from 'node:crypto';

// What both sides of a frame comparison keep of a run, built the same way on the original
// (tools/reference/observations/frame-recording.mjs) and on the game (tests/replays/frame-replay.mjs):
// per render the picture (visible RGBA bytes) and a summary (the cells a case watches), in digests of 32
// renders. With `runs`, also the renders as runs of equal ones: [picture digest, summary, how many
// renders in a row were equal], which stays small and shows where two sides part.
export const RENDERS_PER_INTERVAL = 32;

function digest() {
  let hash = createHash('sha256');

  return {
    event(value) {
      hash.update(JSON.stringify(value)).update('\n');
    },
    bytes(value) {
      hash.update(value);
    },
    finish() {
      const result = hash.digest('base64');

      hash = createHash('sha256');

      return result;
    },
  };
}

/** The first characters of a picture's SHA-256: enough to tell two pictures apart in a fixture. */
function shortDigest(picture) {
  return createHash('sha256').update(picture).digest('base64').slice(0, 11);
}

/** `{ holds: 3 }` also keeps the runs of at least three equal renders. */
export function frameRecorder({ holds = 0 } = {}) {
  const pictures = digest();
  const state = digest();
  const intervals = [];
  const runs = [];
  let renders = 0;

  const closeInterval = () => {
    intervals.push({ render: renders, pictures: pictures.finish(), state: state.finish() });
  };

  return {
    get renders() {
      return renders;
    },
    render(picture, summary) {
      renders++;
      pictures.bytes(picture);
      state.event(summary);

      if (holds) {
        const picture11 = shortDigest(picture);
        const last = runs.at(-1);

        if (last && last[2] === picture11 && JSON.stringify(last[3]) === JSON.stringify(summary)) {
          last[1]++;
        } else {
          runs.push([renders, 1, picture11, summary]);
        }
      }

      if (renders % RENDERS_PER_INTERVAL === 0) {
        closeInterval();
      }
    },
    /** The record: the renders, their intervals, and the holds when they were asked for. */
    finish() {
      if (renders % RENDERS_PER_INTERVAL !== 0) {
        closeInterval();
      }

      return holds
        ? { renders, intervals, holds: runs.filter(([, count]) => count >= holds) }
        : { renders, intervals };
    },
  };
}
