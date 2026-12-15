export const DECIMAL_BASE = 10;
const SECONDS_PER_HUNDRED = 100;

export const SECONDS_PER_TEN = 10;
const STAGE_NUMBERS_SHOWN = 100;

export interface ClockDigits {
  hundreds: number;
  tens: number;
  ones: number;
}

/** The three decimal places the stage timer panel draws for a whole number of seconds. */
export function clockDigits(seconds: number): ClockDigits {
  return {
    hundreds: Math.floor(seconds / SECONDS_PER_HUNDRED) % DECIMAL_BASE,
    tens: Math.floor(seconds / SECONDS_PER_TEN) % DECIMAL_BASE,
    ones: seconds % DECIMAL_BASE,
  };
}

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
