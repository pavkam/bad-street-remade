// The original's title menu and attract demo (see tests/replays/menu-cases.mjs): no seed but the lives of a
// game that is started (one life, the player killed at every stage frame). The recorder is
// frame-recording.mjs and the record is the holds of frame-record.mjs.
import { compactRecord, frameRecorder } from '../../../tests/replays/frame-record.mjs';
import { recordFrames } from './frame-recording.mjs';

const address = {
  activeLives: 0x7599,
  activePlayerOrdinal: 0x759c,
  playerCount: 0x759d,
  playerIndex: 0x7577,
  playerHealth: 0x75fd,
};

/** The case of one menuCases entry, as recordFrames takes it. */
function menuCase(spec) {
  return {
    id: spec.id,
    observeFromFrame: 0,
    endAtRender: spec.end,
    schedule: spec.schedule,
    onFrame({ read, write }) {
      // The demo has no players; a game has one or two.
      if (read(address.playerCount) !== 0) {
        write(address.activeLives, 1);
        write(address.playerHealth + read(address.playerIndex), 0);
      }
    },
    summary: (read) => [
      read(address.playerCount),
      read(address.activeLives),
      read(address.activePlayerOrdinal),
    ],
    recorder: () => frameRecorder({ holds: 3 }),
    result: (recorder, { draws }) => compactRecord(recorder.finish(), draws),
  };
}

export function recordMenu(createSceneReference, assets, spec, graphics, onRender) {
  return recordFrames(createSceneReference, assets, menuCase(spec), graphics, onRender);
}
