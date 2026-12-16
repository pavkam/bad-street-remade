import { createHash } from 'node:crypto';

// What both sides of a name-entry comparison keep of a run, built the same way on the original
// (tools/reference/observations/name-entry.mjs) and on the game (tests/replays/name-entry.mjs):
// per render the picture (visible RGBA bytes) and a summary, in digests of 32 renders; the name
// entry's own bytes whenever they change; the table at the end.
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

/**
 * summary of a render: [lives, active player, [name cursor, name byte offset, entry timeout]] as the
 * original's data segment holds them. (Its score cells are not compared: while a score is inserted
 * into the table the original uses them as scratch space, which the game has no use for.)
 */
export function nameRecorder() {
  const pictures = digest();
  const state = digest();
  const intervals = [];
  const nameBytes = [];
  let renders = 0;
  let lastName = '';

  const closeInterval = () => {
    intervals.push({ render: renders, pictures: pictures.finish(), state: state.finish() });
  };

  return {
    render(picture, summary) {
      renders++;
      globalThis.NAME_WATCH?.(summary);
      pictures.bytes(picture);
      state.event(summary);
      const name = summary[2];

      if (name.join() !== lastName) {
        lastName = name.join();
        nameBytes.push([renders, ...name]);
      }

      if (renders % RENDERS_PER_INTERVAL === 0) {
        closeInterval();
      }
    },
    finish(table, polls, random) {
      if (renders % RENDERS_PER_INTERVAL !== 0) {
        closeInterval();
      }

      return {
        renders,
        polls,
        random,
        nameBytes,
        table: Buffer.from(table).toString('hex'),
        intervals,
      };
    },
  };
}
