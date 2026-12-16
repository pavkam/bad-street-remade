// The original's stage cards: what a game shows from the menu key to the game's end, with the lives lost
// by the player's death at every stage frame (one stage frame after each start; the street's own frames
// are the tapes').
// The cases are tests/replays/stage-cards.mjs; the recorder is
// frame-recording.mjs and the record is the runs of equal renders (picture digest, cells, count).
import { compactRecord, frameRecorder } from '../../../tests/replays/frame-record.mjs';
import { recordFrames } from './frame-recording.mjs';

const address = {
  activeLives: 0x7599,
  alternateLives: 0x75a5,
  playerCount: 0x759d,
  activePlayerOrdinal: 0x759c,
  playerIndex: 0x7577,
  playerHealth: 0x75fd,
  stageDigits: 0x1028,
};

/** The case of one stageCardCases entry, as recordFrames takes it. */
function cardCase(spec) {
  let nextKill = 1;

  return {
    id: spec.id,
    menuKeys: [...spec.menu].map((digit) => ((Number(digit) + 1) << 8) | digit.charCodeAt(0)),
    observeFromFrame: 0,
    onFrame({ read, write }, frame) {
      if (frame === 1) {
        write(address.activeLives, spec.lives);

        if (spec.players === 2) {
          write(address.alternateLives, spec.lives);
        }
      }

      if (frame === nextKill) {
        write(address.playerHealth + read(address.playerIndex), 0);
        nextKill++;
      }
    },
    summary: (read, state) => [
      read(address.activeLives),
      read(address.alternateLives),
      read(address.activePlayerOrdinal),
      read(address.playerCount),
      read(address.stageDigits),
      read(address.stageDigits + 1),
      state.stageVariant.value,
    ],
    recorder: () => frameRecorder({ holds: 3 }),
    result: (recorder, { draws }) => compactRecord(recorder.finish(), draws),
  };
}

export function recordStageCards(createSceneReference, assets, spec, graphics, onRender) {
  return recordFrames(createSceneReference, assets, cardCase(spec), graphics, onRender);
}
