import { GameBoundary } from '../../dist/game/boundary.js';
import { compactRecord, frameRecorder } from './frame-record.mjs';
import { replayFrames } from './frame-replay.mjs';
import { packedFromPoints } from '../adapters/bcd-score.mjs';
import { completionOfByte } from '../adapters/stage-completion.mjs';
import {
  displayedDigitsOf,
  scoreOf,
  secondsOf,
  setScore,
  setSeconds,
} from '../adapters/session-probe.mjs';

const FIRST_SEED_FRAME = 5;
const SECOND_STREET_DIGIT = 50;

/** The score's three packed bytes, low first, as the original keeps them. */
function scoreBytes(player) {
  const packed = scoreOf(player);

  return [packed & 0xff, (packed >>> 8) & 0xff, (packed >>> 16) & 0xff];
}

/** The clock's three digits, hundreds first. */
function timeDigits(session) {
  const seconds = secondsOf(session);

  return [100, 10, 1].map((place) => Math.floor(seconds / place) % 10);
}

/** The case of one stageCountCases entry as the game plays it. */
function countCase(spec) {
  return {
    id: spec.id,
    menuKeys: [['Digit4', '4']],
    pollKeys: { boundary: GameBoundary.HighScoreKey, keys: [['Enter', '\r']] },
    onFrame({ session, entities }, frame) {
      if (frame === FIRST_SEED_FRAME) {
        session.active.lives = spec.lives;
        setScore(session.active, packedFromPoints(spec.points));
        setSeconds(session, spec.seconds);
        session.active.completion = completionOfByte(0);
      } else if (displayedDigitsOf(session.active)[1] === SECOND_STREET_DIGIT) {
        entities.player.health = 0;
      }
    },
    summary: ({ session }) => [
      session.active.lives,
      session.activePlayerOrdinal,
      // At the game over the original uses the score cells as scratch while a score is put into the table.
      session.active.lives === 0 ? '-' : scoreBytes(session.active),
      timeDigits(session),
      displayedDigitsOf(session.active)[1],
    ],
    recorder: () => frameRecorder({ holds: 3 }),
    result: (recorder) => compactRecord(recorder.finish()),
  };
}

/** Plays a case on the game with the original's random draws; returns its record. */
export function replayStageCount(spec, graphics, random, onPicture, pictures) {
  return replayFrames(countCase(spec), graphics, random, onPicture, pictures);
}
