const SECONDS_PER_HUNDRED = 100;
const SECONDS_PER_TEN = 10;
const DECIMAL_BASE = 10;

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
