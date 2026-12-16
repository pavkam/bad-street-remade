import { HighScoreTable } from '../../dist/game/session/high-score-table.js';
import { GameBoundary } from '../../dist/game/boundary.js';
import { packedFromPoints } from '../adapters/bcd-score.mjs';
import { entryScoreOf, entryTimeoutOf, nameTilesOf, setScore } from '../adapters/session-probe.mjs';
import { compactRecord, frameRecorder } from './frame-record.mjs';
import { replayFrames } from './frame-replay.mjs';

const FIRST_SEED_FRAME = 5;
const NAME_BYTES = 6;

// The original's table has a spare row after the last: zero until a score ranks, then the row the
// shifted rows pushed off (the game's table has no spare row, so the adapter keeps what falls off).
const spareRows = new WeakMap();
const { insert } = HighScoreTable.prototype;

HighScoreTable.prototype.insert = function insertAndKeepFallenRow(score) {
  const last = this.rows[this.rows.length - 1];
  const rank = insert.call(this, score);

  if (rank !== undefined) {
    spareRows.set(this, last);
  }

  return rank;
};

/** The table as the original keeps it: per row the score, high byte first, and the name tiles. */
function tableOf({ highScores }) {
  const rows = [...highScores.table.rows, spareRows.get(highScores.table)];

  return rows.flatMap((entry) => {
    if (entry === undefined) {
      return new Array(NAME_BYTES).fill(0);
    }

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
export function replayGameOver(spec, graphics, random, onPicture) {
  return replayFrames(gameOverCase(spec), graphics, random, onPicture);
}
