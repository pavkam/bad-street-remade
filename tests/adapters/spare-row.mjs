import { HighScoreTable } from '../../dist/game/session/high-score-table.js';
import { scoreFromPoints } from '../../dist/game/session/score-value.js';

const BLANK_ROW = { score: scoreFromPoints(0), name: '   ' };

/**
 * The table as the original kept it: the ranked rows, then one spare row, where a new score started
 * before it moved up. The spare row holds nothing until a score ranks, then the row that fell off
 * the table. The recorded runs take at most one score into a new table, so the spare row is the
 * starting table's last row once the table differs from the starting one.
 */
export function rowsWithSpare(table) {
  const starting = new HighScoreTable().rows;
  const changed = JSON.stringify(table.rows) !== JSON.stringify(starting);

  return [...table.rows, changed ? starting.at(-1) : BLANK_ROW];
}
