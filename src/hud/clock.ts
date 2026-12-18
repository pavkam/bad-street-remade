import { ok, validateInteger } from '../utils.js';
import { CLOCK_DIGITS, numberText } from './layout.js';

const LOW_TIME_SECONDS = 10;
const FLASH_FRAMES = 3;

interface Reading {
  seconds: number | undefined;
  dark: boolean;
}

/** The clock display can hold its old reading while the next street scrolls in. */
export interface HudClock extends Reading {
  warningCountdown: number;
  reset(): void;
  hold(): void;
  release(): void;
  show(seconds: number): void;
  resetFlash(): void;
  blinkLowTimeWarning(): void;
  /** The time bonus uses the digits even during the dark half of a flash. */
  text(): string;
  visibleText(): string | undefined;
}

/** A display clock. The caller supplies the remaining time and advances the warning once per frame. */
export function clock(): HudClock {
  let held: Reading | undefined;

  function text(): string {
    const { seconds } = held ?? display;

    return seconds === undefined ? ' '.repeat(CLOCK_DIGITS) : numberText(seconds, CLOCK_DIGITS);
  }

  const display: HudClock = {
    seconds: undefined,
    dark: false,
    warningCountdown: 0,
    reset() {
      display.seconds = undefined;
      display.dark = false;
      held = undefined;
    },
    hold() {
      held = { seconds: display.seconds, dark: display.dark };
    },
    release() {
      held = undefined;
    },
    show(seconds) {
      validateInteger(seconds, 'Clock seconds');

      display.seconds = seconds;
    },
    resetFlash() {
      display.dark = false;
      display.warningCountdown = 0;
    },
    blinkLowTimeWarning() {
      if (display.seconds === undefined || display.seconds >= LOW_TIME_SECONDS) {
        return;
      }

      ok(display.warningCountdown >= 0 && display.warningCountdown < FLASH_FRAMES);

      if (display.warningCountdown === 0) {
        display.warningCountdown = FLASH_FRAMES;
        display.dark = !display.dark;
      }

      display.warningCountdown--;
    },
    text,
    visibleText() {
      return (held ?? display).dark ? undefined : text();
    },
  };

  return display;
}
