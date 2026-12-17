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

      if (picture) {
        pictures.bytes(picture);
      }

      state.event(summary);

      if (holds) {
        const picture11 = picture ? shortDigest(picture) : '';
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

/**
 * A record as a fixture keeps it, one string a line: an interval is 'render picture-digest state-digest', a
 * hold is 'first-render xcount picture-digest cells', and the draws are 'bound:value' pairs in one string.
 */
export function compactRecord({ renders, intervals, holds }, draws) {
  const record = {
    renders,
    intervals: intervals.map(({ render, pictures, state }) => `${render} ${pictures} ${state}`),
    holds: holds.map(
      ([first, count, picture, cells]) => `${first} x${count} ${picture} ${cells.flat().join(',')}`,
    ),
  };

  return draws
    ? { ...record, random: draws.map(([bound, value]) => `${bound}:${value}`).join(' ') }
    : record;
}

/** The draws of a compact record, as the game's random source takes them. */
export function drawsOf(random) {
  return random.split(' ').map((pair) => pair.split(':').map(Number));
}

/** An interval without its picture digest: 'render picture state' as 'render state'. */
function intervalWithoutPicture(interval) {
  if (typeof interval === 'string') {
    const [render, , state] = interval.split(' ');

    return `${render} ${state}`;
  }

  return { render: interval.render, state: interval.state };
}

/** A hold without its picture digest: the first render, how many renders it stayed, and the cells. */
function holdWithoutPicture(hold) {
  const [first, count, , cells] = typeof hold === 'string' ? hold.split(' ') : hold;

  return [first, count, cells];
}

/**
 * What a test compares of a record: the renders, the cells of every interval, and the screens that stay:
 * when each comes, how many renders it stays and its cells. What the screens look like is the game's own
 * affair (the artwork is repainted): tests/present-frames.test.mjs checks the drawing on stand-in pictures.
 */
export function compared({ renders, intervals, holds }) {
  return {
    renders,
    intervals: intervals.map(intervalWithoutPicture),
    holds: holds?.map(holdWithoutPicture),
  };
}

/** What a baseline holds of a case to compare with `compared(played)`: it was stored without pictures. */
export function baselineOf({ renders, intervals, holds }) {
  return { renders, intervals, holds };
}
