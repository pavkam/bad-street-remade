// The original's end of a game of one player: a seed of lives and score at stage frame 5, the player's
// death, the game over, the name entry when the score makes the table, with keys on a schedule (see
// tests/replays/table-cases.mjs). The recorder is frame-recording.mjs; the record is the holds of
// frame-record.mjs and the table at the end.
import { compactRecord, frameRecorder } from '../../../tests/replays/frame-record.mjs';
import { FIRST_SEED_FRAME, points, recordFrames, scoreBytesOf } from './frame-recording.mjs';

const address = {
  activeLives: 0x7599,
  activePlayerOrdinal: 0x759c,
  activeScore: 0x7556,
  playerIndex: 0x7577,
  playerHealth: 0x75fd,
  nameCursor: 0x785c,
  nameOffset: 0x785d,
  nameTimeout: 0x785e,
  table: 0x2328,
};
const TABLE_BYTES = 11 * 6;
const START_KEY = 0x0534;
const ENTER = [0x1c, 13];

/** The case of one gameOverCases entry, as recordFrames takes it. */
function gameOverCase(spec) {
  return {
    id: spec.id,
    menuKeys: [START_KEY],
    pollKeys: { point: points.namePoll, keys: [ENTER] },
    schedule: spec.schedule,
    onFrame({ read, write }, frame) {
      if (frame === FIRST_SEED_FRAME) {
        write(address.activeLives, 1);
        scoreBytesOf(spec.points).forEach((byte, index) =>
          write(address.activeScore + index, byte),
        );
        write(address.playerHealth + read(address.playerIndex), 0);
      }
    },
    summary: (read) => [
      read(address.activeLives),
      read(address.activePlayerOrdinal),
      read(address.nameCursor),
      read(address.nameOffset),
      read(address.nameTimeout) | (read(address.nameTimeout + 1) << 8),
    ],
    recorder: () => frameRecorder({ holds: 3 }),
    result(recorder, { draws, read }) {
      const table = Array.from({ length: TABLE_BYTES }, (_, index) => read(address.table + index));

      return {
        ...compactRecord(recorder.finish(), draws),
        table: Buffer.from(table).toString('hex'),
      };
    },
  };
}

export function recordGameOver(createSceneReference, assets, spec, graphics, onRender) {
  return recordFrames(createSceneReference, assets, gameOverCase(spec), graphics, onRender);
}
