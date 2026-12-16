// Records the original's high-score name entry for the cases of tests/replays/name-cases.mjs. The
// original plays the whole way itself: the menu key starts a game, at stage frame 5 the last life, the
// score and the player's death are seeded (as the tag's scene 'high-score-name' seeds them), and the
// original goes through the death, the end of the game, the name entry and the table back to the menu.
// The run itself is frame-recording.mjs; this file is the case: what it seeds, types and watches.
import { NAME_KEYS } from '../../../tests/replays/name-cases.mjs';
import { nameRecorder } from '../../../tests/replays/name-record.mjs';
import { FIRST_SEED_FRAME, points, recordFrames, scoreBytesOf } from './frame-recording.mjs';

const address = {
  activeLives: 0x7599,
  alternateLives: 0x75a5,
  playerCount: 0x759d,
  activePlayerOrdinal: 0x759c,
  scoreBytes: 0x7556,
  alternateScoreBytes: 0x75a6,
  playerIndex: 0x7577,
  playerHealth: 0x75fd,
  nameCursor: 0x785c,
  nameOffset: 0x785d,
  nameTimeout: 0x785e,
  table: 0x2328,
};
const TABLE_BYTES = 11 * 6;
const SECOND_DEATH_DELAY = 5;
const START_KEY = 0x0534;

/** The case of one name-cases.mjs entry, as recordFrames takes it. */
function nameCase(spec) {
  let secondDeathFrame = null;
  const kill = ({ read, write }) => {
    write(address.playerHealth + read(address.playerIndex), 0);
  };

  return {
    id: spec.id,
    menuKeys: [START_KEY],
    pollKeys: {
      point: points.namePoll,
      keys: spec.keys.map((name) => (name === undefined || name === null ? null : NAME_KEYS[name])),
    },
    onFrame(memory, frame) {
      const { read, write } = memory;

      if (frame === FIRST_SEED_FRAME) {
        write(address.activeLives, 1);
        kill(memory);

        const scoreAt = spec.players === 2 ? address.alternateScoreBytes : address.scoreBytes;

        if (spec.players === 2) {
          write(address.playerCount, 2);
          write(address.alternateLives, 1);
        }

        scoreBytesOf(spec.points).forEach((byte, index) => write(scoreAt + index, byte));
      } else if (
        spec.players === 2 &&
        secondDeathFrame === null &&
        read(address.activePlayerOrdinal) === 2
      ) {
        secondDeathFrame = frame + SECOND_DEATH_DELAY;
      } else if (frame === secondDeathFrame) {
        kill(memory);
      }
    },
    summary: (read) => [
      read(address.activeLives),
      read(address.activePlayerOrdinal),
      [
        read(address.nameCursor),
        read(address.nameOffset),
        read(address.nameTimeout) | (read(address.nameTimeout + 1) << 8),
      ],
    ],
    recorder: nameRecorder,
    result(recorder, { polls, draws, read }) {
      const table = Array.from({ length: TABLE_BYTES }, (_, index) => read(address.table + index));

      return recorder.finish(table, polls, draws);
    },
  };
}

/**
 * Records one case in one graphics profile: the picture and state of every render from the seed on,
 * the name entry's own bytes where they change, the table at the end, and how many polls were asked.
 */
export function recordNameEntry(createSceneReference, assets, spec, graphics, onRender) {
  return recordFrames(createSceneReference, assets, nameCase(spec), graphics, onRender);
}
