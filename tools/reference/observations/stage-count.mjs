// The original's clear of a street: at stage frame 5 the street is cleared (its completion byte at 0),
// with a score, a stage clock and lives seeded, and the player is killed once the next street's card is
// up (its stage digit is 2). The cases are tests/replays/stage-count-cases.mjs; the recorder is
// frame-recording.mjs and the record is the holds of frame-record.mjs.
import { compactRecord, frameRecorder } from '../../../tests/replays/frame-record.mjs';
import { FIRST_SEED_FRAME, points, recordFrames, scoreBytesOf } from './frame-recording.mjs';

const address = {
  activeLives: 0x7599,
  activePlayerOrdinal: 0x759c,
  completion: 0x7598,
  scoreBytes: 0x7556,
  playerIndex: 0x7577,
  playerHealth: 0x75fd,
  timeDigits: 0x75af,
  stageDigits: 0x1028,
};
const START_KEY = 0x0534;
const ENTER = [0x1c, 13];
const SECOND_STREET_DIGIT = 50;

/** The case of one stageCountCases entry, as recordFrames takes it. */
function countCase(spec) {
  return {
    id: spec.id,
    menuKeys: [START_KEY],
    // A score that makes the table asks for a name: Enter at the first poll ends it at once.
    pollKeys: { point: points.namePoll, keys: [ENTER] },
    onFrame({ read, write }, frame) {
      if (frame === FIRST_SEED_FRAME) {
        write(address.activeLives, spec.lives);
        scoreBytesOf(spec.points).forEach((byte, index) => write(address.scoreBytes + index, byte));
        [100, 10, 1].forEach((place, index) => {
          write(address.timeDigits + index, Math.floor(spec.seconds / place) % 10);
        });
        write(address.completion, 0);
      } else if (read(address.stageDigits + 1) === SECOND_STREET_DIGIT) {
        write(address.playerHealth + read(address.playerIndex), 0);
      }
    },
    summary: (read) => [
      read(address.activeLives),
      read(address.activePlayerOrdinal),
      // At the game over the original uses the score cells as scratch while a score is put into the table.
      read(address.activeLives) === 0
        ? '-'
        : [0, 1, 2].map((index) => read(address.scoreBytes + index)),
      [0, 1, 2].map((index) => read(address.timeDigits + index)),
      read(address.stageDigits + 1),
    ],
    recorder: () => frameRecorder({ holds: 3 }),
    result: (recorder, { draws }) => compactRecord(recorder.finish(), draws),
  };
}

export function recordStageCount(createSceneReference, assets, spec, graphics, onRender) {
  return recordFrames(createSceneReference, assets, countCase(spec), graphics, onRender);
}
