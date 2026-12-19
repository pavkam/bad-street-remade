import { recordedSessionOf } from '../adapters/session-probe.mjs';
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
    onFrame({ session, playfield: { units } }) {
      // The demo has no players; a game has one or two.
      if (!session.isDemo) {
        session.active.lives = 1;
        units.player.health = 0;
      }
    },
    summary: (game) => {
      const { playerCount, lives, ordinal } = recordedSessionOf(game);

      return [playerCount, lives, ordinal];
    },
    recorder: () => frameRecorder({ holds: 3 }),
    result: (recorder) => compactRecord(recorder.finish()),
  };
}

/** Plays a case on the game with the tape's random draws; returns its record. */
export function replayMenu(spec, random) {
  return replayFrames(menuCase(spec), random);
}
