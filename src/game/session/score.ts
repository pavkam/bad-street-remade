import { MAX_PLAYER_LIVES, SoundSequence } from '../game-rules.js';
import { BYTE_MASK, LOW_NIBBLE_MASK, requiredAt } from '../encoding.js';
import type { GameComponents } from '../components.js';
import type { DrawnLivesBar } from '../rendering/tiles.js';

const BONUS_LIFE_SCORE_BANDS = [0x05, 0x10] as const;
const TIME_BONUS_ROUNDS = 10;

export interface ScoreAddition {
  low: number;
  middle: number;
}
export interface ScoreResult {
  bonusLife: boolean;
  lives: number;
  score: readonly [number, number, number];
}

function addDecimalByte(
  inputLeft: number,
  inputRight: number,
  incoming: boolean,
): {
  digit: number;
  carry: boolean;
} {
  let left = inputLeft;
  let right = inputRight;

  left &= BYTE_MASK;
  right &= BYTE_MASK;
  const sum = left + right + Number(incoming);
  const truncated = sum & BYTE_MASK;
  const halfCarry = ((left ^ right ^ truncated) & 16) !== 0;
  const binaryCarry = sum > BYTE_MASK;
  let adjusted = truncated;

  if ((truncated & LOW_NIBBLE_MASK) > 9 || halfCarry) {
    adjusted += 6;
  }

  const carry = truncated > 0x99 || binaryCarry;

  if (carry) {
    adjusted += 0x60;
  }

  return { digit: adjusted & BYTE_MASK, carry };
}

/** PlayerScore owns this subsystem's values and operations. */
export class PlayerScore {
  constructor(readonly game: GameComponents) {}
  awardTimeBonus(digits: readonly number[], redrawLives: () => DrawnLivesBar | undefined): void {
    const hundreds = requiredAt(digits, 0);
    const tens = requiredAt(digits, 1) << 4;
    const ones = requiredAt(digits, 2);
    let remaining = TIME_BONUS_ROUNDS;

    const credit = (addition: ScoreAddition): number => {
      let nextCell = 0;

      this.addPackedBcdScore(addition, () => {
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

  addPackedBcdScore(addition: ScoreAddition, redrawLives: () => void): ScoreResult {
    const low = addDecimalByte(addition.low, this.game.session.active.score[0], false);
    const middle = addDecimalByte(addition.middle, this.game.session.active.score[1], low.carry);
    const high = addDecimalByte(0, this.game.session.active.score[2], middle.carry);

    this.game.session.active.score[0] = low.digit & 255;
    this.game.session.active.score[1] = middle.digit & 255;
    this.game.session.active.score[2] = high.digit & 255;
    const bonusLife =
      BONUS_LIFE_SCORE_BANDS.some((band) => band === high.digit) &&
      this.game.session.active.lives !== MAX_PLAYER_LIVES;

    if (bonusLife) {
      this.game.session.active.lives = (this.game.session.active.lives + 1) & BYTE_MASK;
      this.game.audio.soundSequence = SoundSequence.ExtraLife;
      redrawLives();
    }

    return {
      bonusLife,
      lives: this.game.session.active.lives,
      score: [low.digit, middle.digit, high.digit],
    };
  }
}
