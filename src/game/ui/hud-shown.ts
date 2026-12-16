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

  /**
   * Rule clock-waits-for-street. A stage starts the clock at its full time while the street scrolls
   * in, and the picture keeps showing what the clock's cells showed until the street has scrolled in:
   * after the first start the clock's last reading (a death's, a cleared stage's) or 0, and the new
   * time appears when the entry ends. The cells' glyphs and inks as the picture shows them; undefined
   * when the picture follows the clock.
   */
  private entryPicture: { glyphs: readonly number[]; inks: readonly number[] } | undefined =
    undefined;

  /** The status panel is rebuilt: the clock is blank and in the blank ink. */
  reset(): void {
    this.clockSeconds = undefined;
    this.clockInk = hudInk.blank;
    this.entryPicture = undefined;
  }

  /** A stage entry begins: the picture keeps these cells (the clock's, as they stand now) until the street is in. */
  holdPicture(glyphs: readonly number[], inks: readonly number[]): void {
    this.entryPicture = { glyphs, inks };
  }

  /** The street has scrolled in: the picture follows the clock again. */
  releasePicture(): void {
    this.entryPicture = undefined;
  }

  /** The glyph the picture holds for a cell of the clock (its digit), or undefined when it follows the clock. */
  heldGlyph(digit: number): number | undefined {
    return this.entryPicture?.glyphs[digit];
  }

  /** The ink the picture holds for a cell of the clock (its digit), or undefined when it follows the clock. */
  heldInk(digit: number): number | undefined {
    return this.entryPicture?.inks[digit];
  }

  /** The tile of each digit of the clock as shown now (blank tiles before the first write). */
  clockTiles(): readonly number[] {
    return this.clockSeconds === undefined
      ? Array.from({ length: hudLayout.timer.digits }, () => 0)
      : numberTiles(this.clockSeconds, hudLayout.timer.digits);
  }
}
