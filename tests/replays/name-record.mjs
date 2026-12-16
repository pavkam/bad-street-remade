import { frameRecorder, RENDERS_PER_INTERVAL } from './frame-record.mjs';

// What both sides of a name-entry comparison keep of a run, built the same way on the original
// (tools/reference/observations/name-entry.mjs) and on the game (tests/replays/name-entry.mjs): the
// frame record (tests/replays/frame-record.mjs) of every render, the name entry's own bytes whenever
// they change, and the table at the end.
export { RENDERS_PER_INTERVAL };

/**
 * summary of a render: [lives, active player, [name cursor, name byte offset, entry timeout]] as the
 * original's data segment holds them. (Its score cells are not compared: while a score is inserted
 * into the table the original uses them as scratch space, which the game has no use for.)
 */
export function nameRecorder() {
  const frames = frameRecorder();
  const nameBytes = [];
  let lastName = '';

  return {
    render(picture, summary) {
      globalThis.NAME_WATCH?.(summary);
      frames.render(picture, summary);
      const name = summary[2];

      if (name.join() !== lastName) {
        lastName = name.join();
        nameBytes.push([frames.renders, ...name]);
      }
    },
    finish(table, polls, random) {
      const { renders, intervals } = frames.finish();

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
