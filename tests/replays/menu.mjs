import { compactRecord, frameRecorder } from './frame-record.mjs';
import { replayFrames } from './frame-replay.mjs';

/** The case of one menuCases entry as the game plays it. */
function menuCase(spec) {
  return {
    id: spec.id,
    observeBeforeStage: true,
    observeFromFrame: 0,
    endAtRender: spec.end,
    schedule: spec.schedule,
    onFrame({ session, entities }) {
      // The demo has no players; a game has one or two.
      if (session.playerCount !== 0) {
        session.active.lives = 1;
        entities.player.health = 0;
      }
    },
    summary: ({ session }) => [
      session.playerCount,
      session.active.lives,
      session.activePlayerOrdinal,
    ],
    recorder: () => frameRecorder({ holds: 3 }),
    result: (recorder) => compactRecord(recorder.finish()),
  };
}

/** Plays a case on the game with the original's random draws; returns its record. */
export function replayMenu(spec, graphics, random, onPicture, pictures) {
  return replayFrames(menuCase(spec), graphics, random, onPicture, pictures);
}
