import { compactRecord, frameRecorder } from './frame-record.mjs';
import { replayFrames } from './frame-replay.mjs';
import { displayedDigitsOf } from '../adapters/session-probe.mjs';

/** The game's key for a menu digit: [physical key, character]. */
function menuKey(digit) {
  return [`Digit${digit}`, digit];
}

/** The case of one stageCardCases entry as the game plays it. */
function cardCase(spec) {
  let nextKill = 1;

  return {
    id: spec.id,
    menuKeys: [...spec.menu].map(menuKey),
    observeFromFrame: 0,
    onFrame({ session, entities }, frame) {
      if (frame === 1) {
        session.active.lives = spec.lives;

        if (spec.players === 2) {
          session.alternate.lives = spec.lives;
        }
      }

      if (frame === nextKill) {
        entities.player.health = 0;
        nextKill++;
      }
    },
    summary: ({ session }) => [
      session.active.lives,
      session.alternate.lives,
      session.activePlayerOrdinal,
      session.playerCount,
      ...displayedDigitsOf(session.active),
      session.active.streetId,
    ],
    recorder: () => frameRecorder({ holds: 3 }),
    result: (recorder) => compactRecord(recorder.finish()),
  };
}

/** Plays a case on the game with the original's random draws; returns its record. */
export function replayStageCards(spec, graphics, random, onPicture, pictures) {
  return replayFrames(cardCase(spec), graphics, random, onPicture, pictures);
}
