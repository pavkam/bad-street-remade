import { rowsWithSpare } from '../adapters/spare-row.mjs';
import { GameBoundary } from '../../dist/game/boundary.js';
import { packedFromPoints } from '../adapters/bcd-score.mjs';
import { entryScoreOf, entryTimeoutOf, nameTilesOf, setScore } from '../adapters/session-probe.mjs';
import { compactRecord, frameRecorder } from './frame-record.mjs';
import { replayFrames } from './frame-replay.mjs';

const FIRST_SEED_FRAME = 5;
const NAME_BYTES = 6;

/** The table as the original keeps it: per row the score, high byte first, and the name tiles. */
function tableOf({ highScores }) {
  return rowsWithSpare(highScores.table).flatMap((entry) => {
    const score = entryScoreOf(entry);

    return [(score >>> 16) & 0xff, (score >>> 8) & 0xff, score & 0xff, ...nameTilesOf(entry.name)];
  });
}

/** The case of one gameOverCases entry as the game plays it. */
function gameOverCase(spec) {
  let lastEntry;

  return {
    id: spec.id,
    menuKeys: [['Digit4', '4']],
    pollKeys: { boundary: GameBoundary.HighScoreKey, keys: [['Enter', '\r']] },
    schedule: spec.schedule,
    onFrame({ session, entities }, frame) {
      if (frame === FIRST_SEED_FRAME) {
        session.active.lives = 1;
        setScore(session.active, packedFromPoints(spec.points));
        entities.player.health = 0;
      }
    },
    summary({ session, highScores }) {
      lastEntry = highScores.nameEntry ?? lastEntry;

      return [
        session.active.lives,
        session.activePlayerOrdinal,
        lastEntry?.letters ?? 0,
        lastEntry ? lastEntry.rank * NAME_BYTES + lastEntry.letters : 0,
        entryTimeoutOf(lastEntry),
      ];
    },
    recorder: () => frameRecorder({ holds: 3 }),
    result: (recorder, { components }) => ({
      ...compactRecord(recorder.finish()),
      table: Buffer.from(tableOf(components)).toString('hex'),
    }),
  };
}

/** Plays a case on the game with the original's random draws; returns its record. */
export function replayGameOver(spec, graphics, random, onPicture, pictures) {
  return replayFrames(gameOverCase(spec), graphics, random, onPicture, pictures);
}
