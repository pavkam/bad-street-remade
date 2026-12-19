import { compactRecord, frameRecorder } from './frame-record.mjs';
import { replayFrames } from './frame-replay.mjs';
import { displayedDigitsOf, ordinalOfTurn, playerCountOf } from '../adapters/session-probe.mjs';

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
    onFrame({ session, playfield: { units } }, frame) {
      if (frame === 1) {
        session.active.lives = spec.lives;

        if (spec.players === 2) {
          session.alternate.lives = spec.lives;
        }
      }

      if (frame === nextKill) {
        units.player.health = 0;
        nextKill++;
      }
    },
    summary: ({ session }) => [
      session.active.lives,
      session.alternate.lives,
      ordinalOfTurn(session.turn),
      playerCountOf(session),
      ...displayedDigitsOf(session.active),
      session.active.streetIndex + 1,
    ],
    recorder: () => frameRecorder({ holds: 3 }),
    result: (recorder) => compactRecord(recorder.finish()),
  };
}

/** Plays a case on the game with the tape's random draws; returns its record. */
export function replayStageCards(spec, random) {
  return replayFrames(cardCase(spec), random);
}
