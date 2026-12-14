const STAGE_NUMBERS_SHOWN = 100;
const DECIMAL_BASE = 10;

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
