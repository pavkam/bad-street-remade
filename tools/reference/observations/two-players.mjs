// The original's games of two players: the lives and the scores of both players are seeded at stage frame
// 1 and the rule of tests/replays/two-player-cases.mjs kills the player to move (or clears a street). The
// recorder is frame-recording.mjs and the record is the holds of frame-record.mjs.
import { compactRecord, frameRecorder } from '../../../tests/replays/frame-record.mjs';
import { twoPlayerRule } from '../../../tests/replays/two-player-cases.mjs';
import { points, recordFrames, scoreBytesOf } from './frame-recording.mjs';

const address = {
  activeLives: 0x7599,
  alternateLives: 0x75a5,
  activeScore: 0x7556,
  alternateScore: 0x75a6,
  completion: 0x7598,
  activePlayerOrdinal: 0x759c,
  playerCount: 0x759d,
  playerIndex: 0x7577,
  playerHealth: 0x75fd,
  timeDigits: 0x75af,
  stageDigits: 0x1028,
  alternateStageDigits: 0x75a2,
};
const KEY_START = 0x0534;
const ENTER = [0x1c, 13];

/** The case of one twoPlayerCases entry, as recordFrames takes it. */
function twoPlayerCase(spec) {
  const rule = twoPlayerRule(spec);
  let player = 0;
  let turnFrames = 0;

  return {
    id: spec.id,
    menuKeys: [0x0332, KEY_START],
    // A score that makes the table asks for a name: Enter at the first poll ends it at once.
    pollKeys: { point: points.namePoll, keys: [ENTER, ENTER] },
    onFrame({ read, write }, frame) {
      if (frame === 1) {
        write(address.activeLives, spec.lives[0]);
        write(address.alternateLives, spec.lives[1]);
        scoreBytesOf(spec.points[0]).forEach((byte, index) => {
          write(address.activeScore + index, byte);
        });
        scoreBytesOf(spec.points[1]).forEach((byte, index) => {
          write(address.alternateScore + index, byte);
        });
      }

      const ordinal = read(address.activePlayerOrdinal);

      turnFrames = ordinal === player ? turnFrames + 1 : 1;
      player = ordinal;

      switch (rule({ player, turnFrames, digit: read(address.stageDigits + 1) })) {
        case 'seed':
          [100, 10, 1].forEach((place, index) => {
            write(address.timeDigits + index, Math.floor(10 / place) % 10);
          });
          write(address.completion, 0);
          break;
        case 'kill':
          write(address.playerHealth + read(address.playerIndex), 0);
          break;
        default:
          break;
      }
    },
    summary: (read) => {
      const activeOut = read(address.activeLives) === 0;
      const over = activeOut && read(address.alternateLives) === 0;

      return [
        read(address.activeLives),
        read(address.alternateLives),
        read(address.activePlayerOrdinal),
        // While the table is filled the original uses the active score's cells as scratch (and the
        // alternate's too once both players are out).
        activeOut ? '-' : [0, 1, 2].map((index) => read(address.activeScore + index)),
        over ? '-' : [0, 1, 2].map((index) => read(address.alternateScore + index)),
        read(address.stageDigits + 1),
        read(address.alternateStageDigits + 1),
      ];
    },
    observeFromFrame: 0,
    recorder: () => frameRecorder({ holds: 3 }),
    result: (recorder, { draws }) => compactRecord(recorder.finish(), draws),
  };
}

export function recordTwoPlayers(createSceneReference, assets, spec, graphics, onRender) {
  return recordFrames(createSceneReference, assets, twoPlayerCase(spec), graphics, onRender);
}
