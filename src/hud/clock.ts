// The clock in the middle of the status panel: the seconds left, held while a street scrolls in,
// and the low-time warning that flashes its digits.
import type { GameSession } from '../game-session.js';
import { numberText } from '../rendering/font.js';
import { SCREEN_COLOURS } from '../rendering/drawing.js';
import { CLOCK_DIGITS, GAUGE_COLUMN, labelBeforeGauge, TURN_ROW } from './layout.js';
import { PanelLayer, type PanelLook, type PanelPainter } from './panel-painter.js';

/** The clock's digits and the word before them. */
export const CLOCK_PLACE = {
  label: labelBeforeGauge('TIME', TURN_ROW),
  at: { column: GAUGE_COLUMN, row: TURN_ROW },
  digits: CLOCK_DIGITS,
} as const;

/** The clock flashes below this many seconds. */
const LOW_TIME_SECONDS = 10;
/** The clock flashes once every this many frames. */
const LOW_TIME_FLASH_FRAMES = 3;

interface ClockReading {
  readonly seconds: number | undefined;
  readonly dark: boolean;
}

export class HudClock extends PanelLayer {
  /** Whether the word TIME is on the panel: from the panel's first build. */
  labelled = false;
  /** The seconds on the digits; undefined while they are blank (before the first write). */
  seconds: number | undefined = undefined;
  /** Whether the digits are dark, drawn in the background colour (the low-time warning alternates it). */
  dark = false;
  /** Updates to pass before the low-time warning flashes again; it flashes when this is zero. */
  warningCountdown = 0;

  /**
   * Rule clock-waits-for-street. A stage starts the clock at its full time while the street scrolls
   * in, and the picture keeps showing what the clock showed until the street has scrolled in: at the
   * first start 0, after a cleared stage the seconds that were left, after a lost life or at a
   * checkpoint start the seconds on the clock when the life was lost; the new time appears when the
   * entry ends. The reading held for that time; undefined when the picture follows the clock.
   */
  private entryReading: ClockReading | undefined = undefined;

  constructor(
    private readonly game: { readonly session: Pick<GameSession, 'isDemo' | 'secondsRemaining'> },
    look: PanelLook,
  ) {
    super(look);
  }

  /** The panel is rebuilt: the word is on it, the digits are blank and lit. */
  reset(): void {
    this.labelled = true;
    this.seconds = undefined;
    this.dark = false;
    this.entryReading = undefined;
  }

  /** A stage entry begins: the picture keeps the reading as it stands now until the street is in. */
  hold(): void {
    this.entryReading = { seconds: this.seconds, dark: this.dark };
  }

  /** The street has scrolled in: the picture follows the clock again. */
  release(): void {
    this.entryReading = undefined;
  }

  /** The clock as the picture shows it: its reading, held while the street scrolls in. */
  reading(): ClockReading {
    return this.entryReading ?? { seconds: this.seconds, dark: this.dark };
  }

  /** The digits as the picture shows them now: blank before the first write. */
  text(): string {
    const { seconds } = this.reading();

    return seconds === undefined ? ' '.repeat(CLOCK_DIGITS) : numberText(seconds, CLOCK_DIGITS);
  }

  /** The digits show the session clock's seconds. */
  show(): void {
    this.seconds = this.game.session.secondsRemaining;
  }

  /** The digits are lit again, and the warning flashes at once. */
  resetFlash(): void {
    this.dark = false;
    this.warningCountdown = 0;
  }

  /** Under the low-time mark the digits flash, every few updates. */
  blinkLowTimeWarning(): void {
    if (this.game.session.isDemo || this.game.session.secondsRemaining >= LOW_TIME_SECONDS) {
      return;
    }

    if (this.warningCountdown > 0) {
      this.warningCountdown--;

      return;
    }

    this.warningCountdown = LOW_TIME_FLASH_FRAMES - 1;
    this.dark = !this.dark;
  }

  protected paint(painter: PanelPainter): void {
    const colours = SCREEN_COLOURS;

    if (this.labelled) {
      painter.text(CLOCK_PLACE.label.at, CLOCK_PLACE.label.text, colours.text);
    }

    painter.text(
      CLOCK_PLACE.at,
      this.text(),
      this.reading().dark ? colours.ground : colours.highlight,
    );
  }
}
