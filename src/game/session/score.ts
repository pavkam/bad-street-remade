import { MAX_PLAYER_LIVES, SoundSequence } from '../game-rules.js';
import { BYTE_MASK } from '../encoding.js';
import type { GameComponents } from '../components.js';
import type { DrawnLivesBar } from '../rendering/tiles.js';
import {
  addToScore,
  isInExtraLifeBand,
  type Score,
  type ScoreAddition,
  tensNibble,
} from './score-value.js';
import { clockDigits } from './stage-clock.js';

const TIME_BONUS_ROUNDS = 10;

export interface ScoreResult {
  bonusLife: boolean;
  lives: number;
  score: Score;
}

/** PlayerScore owns this subsystem's values and operations. */
export class PlayerScore {
  constructor(readonly game: GameComponents) {}
  awardTimeBonus(seconds: number, redrawLives: () => DrawnLivesBar | undefined): void {
    const digits = clockDigits(seconds);
    const hundreds = digits.hundreds;
    const tens = tensNibble(digits.tens);
    const ones = digits.ones;
    let remaining = TIME_BONUS_ROUNDS;

    const credit = (addition: ScoreAddition): number => {
      let nextCell = 0;

      this.award(addition, () => {
        const bar = redrawLives();

        if (bar) {
          // Each actual redraw restarts the count at the new number of lives.
          remaining = bar.lives;
          nextCell = bar.nextCell;
        }
      });

      return nextCell;
    };

    while (remaining > 0) {
      // Only the tens addition inherits the cell just left of the lives bar.
      // Use its value directly as the middle score byte, including P2's 0x6d.
      const nextCell = credit({ low: ones, middle: 0 });

      credit({ low: tens, middle: nextCell });
      credit({ low: 0, middle: hundreds });
      remaining--;
    }
  }

  award(addition: ScoreAddition, redrawLives: () => void): ScoreResult {
    const { active } = this.game.session;

    active.score = addToScore(active.score, addition);
    const bonusLife = isInExtraLifeBand(active.score) && active.lives !== MAX_PLAYER_LIVES;

    if (bonusLife) {
      active.lives = (active.lives + 1) & BYTE_MASK;
      this.game.audio.soundSequence = SoundSequence.ExtraLife;
      redrawLives();
    }

    return { bonusLife, lives: active.lives, score: active.score };
  }
}
