const STAGE_NUMBERS_SHOWN = 100;
const DECIMAL_BASE = 10;

export const DIGIT_CHARACTER_BASE = 48;
/** The stored character a zero tens digit leaves in the stage label, which draws as a blank cell. */
const BLANK_TENS_CHARACTER = 47;

export interface StageNumberDigits {
  tens: number;
  ones: number;
}

/** The two decimal places the stage panels show; the count wraps back to zero after 99. */
export function stageNumberDigits(stageNumber: number): StageNumberDigits {
  return {
    tens: Math.floor(stageNumber / DECIMAL_BASE) % DECIMAL_BASE,
    ones: stageNumber % DECIMAL_BASE,
  };
}

export function nextStageNumber(stageNumber: number): number {
  return (stageNumber + 1) % STAGE_NUMBERS_SHOWN;
}

/**
 * The stored characters the "STAGE nn" label reads. A zero tens digit becomes a character
 * that draws as a blank cell, as in the original.
 */
export function stageLabelCharacters(stageNumber: number): StageNumberDigits {
  const { tens, ones } = stageNumberDigits(stageNumber);

  return {
    tens: tens === 0 ? BLANK_TENS_CHARACTER : DIGIT_CHARACTER_BASE + tens,
    ones: DIGIT_CHARACTER_BASE + ones,
  };
}

/**
 * The original leaves the incremented ones character in the progress byte when a stage is
 * passed. Only "not zero" is read from it, but the exact byte travels between the two players.
 */
export function progressAfterStage(previousStageNumber: number): number {
  return DIGIT_CHARACTER_BASE + stageNumberDigits(previousStageNumber).ones + 1;
}
