import { SCORE_LIMIT } from '../game/session.js';
import type { HighScore, ScoreStore } from './index.js';

// Every page of the site shares one storage, so the entry carries the name of the game.
const STORAGE_KEY = 'bad-street-remade.high-scores';

/** Anyone can write to the browser's storage. Only an entry the game could have made comes back. */
function isScore(entry: unknown): entry is HighScore {
  if (typeof entry !== 'object' || entry === null) {
    return false;
  }

  const { name, score } = entry as Partial<Record<keyof HighScore, unknown>>;

  return (
    typeof name === 'string' &&
    /^[0-9A-Z?][0-9A-Z ]{2}$/.test(name) &&
    typeof score === 'number' &&
    Number.isInteger(score) &&
    score >= 0 &&
    score < SCORE_LIMIT
  );
}

/**
 * The player's scores in this browser. A browser can refuse to store anything, as some do in a private
 * window. The scores then last until the page closes.
 */
export const browserScores: ScoreStore = {
  read() {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');

      return Array.isArray(saved) ? saved.filter(isScore) : [];
    } catch {
      return [];
    }
  },
  write(scores) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
    } catch (error) {
      console.warn('The high scores could not be saved', error);
    }
  },
};
