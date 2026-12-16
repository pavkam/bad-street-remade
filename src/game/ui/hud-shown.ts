import { numberTiles } from './font.js';
import { hudInk, hudLayout } from './hud-layout.js';

/**
 * What the status panel shows of the clock, kept as values: the seconds on the digits and the ink they
 * are drawn in. The panel asks this record where it used to read its own tile cells back, so what the
 * clock does (writing only the digits that change, blinking, copying its digits to the time bonus line)
 * no longer depends on what another screen left in those cells.
 */
export class HudShown {
  /** The seconds on the clock's digits; undefined while the digits are blank (before the first write). */
  clockSeconds: number | undefined = undefined;
  /** The ink of the clock's digits: the blank ink hides them, the text ink shows them. */
  clockInk: number = hudInk.blank;

  /** The status panel is rebuilt: the clock is blank and in the blank ink. */
  reset(): void {
    this.clockSeconds = undefined;
    this.clockInk = hudInk.blank;
  }

  /** The tile of each digit of the clock as shown now (blank tiles before the first write). */
  clockTiles(): readonly number[] {
    return this.clockSeconds === undefined
      ? Array.from({ length: hudLayout.timer.digits }, () => 0)
      : numberTiles(this.clockSeconds, hudLayout.timer.digits);
  }
}
