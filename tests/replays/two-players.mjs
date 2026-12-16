import { GameBoundary } from '../../dist/game/boundary.js';
import { packedFromPoints } from '../adapters/bcd-score.mjs';
import { completionOfByte } from '../adapters/stage-completion.mjs';
import {
  displayedDigitsOf,
  recordedStageNumberOf,
  scoreOf,
  setScore,
  setSeconds,
} from '../adapters/session-probe.mjs';
import { compactRecord, frameRecorder } from './frame-record.mjs';
import { replayFrames } from './frame-replay.mjs';
import { twoPlayerRule } from './two-player-cases.mjs';

/** The score's three packed bytes, low first, as the original keeps them. */
function scoreBytes(player) {
  const packed = scoreOf(player);

  return [packed & 0xff, (packed >>> 8) & 0xff, (packed >>> 16) & 0xff];
}

/** The case of one twoPlayerCases entry as the game plays it. */
function twoPlayerCase(spec) {
  const rule = twoPlayerRule(spec);
  let player = 0;
  let turnFrames = 0;

  return {
    id: spec.id,
    menuKeys: [
      ['Digit2', '2'],
      ['Digit4', '4'],
    ],
    // A score that makes the table asks for a name: Enter at the first poll ends it at once.
    pollKeys: {
      boundary: GameBoundary.HighScoreKey,
      keys: [
        ['Enter', '\r'],
        ['Enter', '\r'],
      ],
    },
    observeFromFrame: 0,
    onFrame({ session, entities }, frame) {
      if (frame === 1) {
        session.active.lives = spec.lives[0];
        session.alternate.lives = spec.lives[1];
        setScore(session.active, packedFromPoints(spec.points[0]));
        setScore(session.alternate, packedFromPoints(spec.points[1]));
      }

      const ordinal = session.activePlayerOrdinal;

      turnFrames = ordinal === player ? turnFrames + 1 : 1;
      player = ordinal;

      switch (rule({ player, turnFrames, digit: displayedDigitsOf(session.active)[1] })) {
        case 'seed':
          setSeconds(session, 10);
          session.active.completion = completionOfByte(0);
          break;
        case 'kill':
          entities.player.health = 0;
          break;
        default:
          break;
      }
    },
    summary: ({ session }) => {
      const activeOut = session.active.lives === 0;
      const over = activeOut && session.alternate.lives === 0;

      return [
        session.active.lives,
        session.alternate.lives,
        session.activePlayerOrdinal,
        activeOut ? '-' : scoreBytes(session.active),
        over ? '-' : scoreBytes(session.alternate),
        displayedDigitsOf(session.active)[1],
        (recordedStageNumberOf(session.alternate) % 10) + 48,
      ];
    },
    recorder: () => frameRecorder({ holds: 3 }),
    result: (recorder) => compactRecord(recorder.finish()),
  };
}

/** Plays a case on the game with the original's random draws; returns its record. */
export function replayTwoPlayers(spec, random, onPicture, pictures) {
  return replayFrames(twoPlayerCase(spec), random, onPicture, pictures);
}
