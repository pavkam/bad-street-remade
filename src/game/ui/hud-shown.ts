import type { PlayerOrdinal } from '../session/player-ordinal.js';
import { GlyphTile, numberTiles } from './font.js';
import type { Score } from '../session/score-value.js';
import { hudInk, hudLayout } from './hud-layout.js';

/** A stamina gauge as drawn: its frame (every segment filled, closed by the end cap), then the segments filled. */
export interface GaugeValue {
  framed: boolean;
  filled: number;
}

/** The glyph and ink of each of a gauge's cells (its segments, then the end cap) for a value. */
export function gaugeCells(gauge: GaugeValue): { glyphs: number[]; inks: number[] } {
  const segments = hudLayout.stamina.segments;

  if (!gauge.framed) {
    return {
      glyphs: Array.from({ length: segments + 1 }, () => GlyphTile.blank),
      inks: Array.from({ length: segments + 1 }, () => hudInk.blank),
    };
  }

  return {
    glyphs: Array.from({ length: segments + 1 }, (_, cell) =>
      cell === segments ? GlyphTile.staminaEnd : GlyphTile.staminaSegment,
    ),
    inks: Array.from({ length: segments + 1 }, (_, cell) =>
      cell < gauge.filled || cell === segments ? hudInk.filled : hudInk.depleted,
    ),
  };
}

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
   * in, and the picture keeps showing what the clock showed until the street has scrolled in: at the
   * first start 0, after a cleared stage the seconds that were left, after a lost life or at a
   * checkpoint start the seconds on the clock when the life was lost; the new time appears when the
   * entry ends. The reading and ink held for that time; undefined when the picture follows the clock.
   */
  private entryReading: { seconds: number | undefined; ink: number } | undefined = undefined;

  /**
   * The stage number the panels show: whose panel carries it (a player without a panel has the
   * unassigned indicator) and the number; the other player's panel is blank. Undefined while no
   * stage number is shown (the panel was just built, or the demo plays, which draws none).
   */
  stageNumber: { player: PlayerOrdinal; number: number } | undefined = undefined;
  /** The player whose turn label is shown (the other panel's is blank); undefined while none is shown. */
  turnPlayer: PlayerOrdinal | undefined = undefined;

  /** Whether the panel's fixed words (TIME, PLAYER) are on it: from the panel's first build. */
  labelsBuilt = false;
  /** The player's stamina gauge: whether its frame is drawn and how many segments are filled. */
  playerGauge: GaugeValue = { framed: false, filled: 0 };
  /** The opponent's stamina gauge, as the game last drew it. */
  opponentGauge: GaugeValue = { framed: false, filled: 0 };
  /**
   * The cells of the opponent's gauge segments as the picture shows them, which lag the gauge above
   * (rule picture-holds-cells, see `RepaintBox`): the glyph and ink of each segment.
   */
  readonly opponentShown = {
    glyphs: Array.from({ length: hudLayout.stamina.segments }, () => 0),
    inks: Array.from({ length: hudLayout.stamina.segments }, () => 0),
  };

  /** The scores as the panels show them (a score appears when it is drawn, not when it is counted): first and second panel. */
  scores: [Score | undefined, Score | undefined] = [undefined, undefined];
  /** The lives bars as the panels show them: first and second panel. */
  lives: [number | undefined, number | undefined] = [undefined, undefined];
  /** The leader's initials as the panel shows them; undefined while the leader's line is not drawn. */
  leaderName: string | undefined = undefined;
  /** Whether the opponent's label is on the panel (it is framed for a live opponent). */
  opponentLabelShown = false;

  /** The status panel is rebuilt: its words are on it, the clock is blank and in the blank ink. */
  reset(): void {
    this.labelsBuilt = true;
    this.opponentLabelShown = false;
    this.playerGauge = { framed: false, filled: 0 };
    this.opponentGauge = { framed: false, filled: 0 };
    this.scores = [undefined, undefined];
    this.lives = [undefined, undefined];
    this.leaderName = undefined;
    this.clockSeconds = undefined;
    this.clockInk = hudInk.blank;
    this.entryReading = undefined;
    this.stageNumber = undefined;
    this.turnPlayer = undefined;
  }

  /** A stage entry begins: the picture keeps the clock's reading and ink as they stand now until the street is in. */
  holdReading(): void {
    this.entryReading = { seconds: this.clockSeconds, ink: this.clockInk };
  }

  /** The street has scrolled in: the picture follows the clock again. */
  releaseReading(): void {
    this.entryReading = undefined;
  }

  /** The glyph the picture shows for a digit of the clock while the reading is held, or undefined when it follows the clock. */
  heldGlyph(digit: number): number | undefined {
    const held = this.entryReading;

    if (held === undefined) {
      return undefined;
    }

    return held.seconds === undefined
      ? 0
      : numberTiles(held.seconds, hudLayout.timer.digits)[digit];
  }

  /** The ink the picture shows for the clock's digits while the reading is held, or undefined when it follows the clock. */
  heldInk(digit: number): number | undefined {
    return digit >= 0 && digit < hudLayout.timer.digits ? this.entryReading?.ink : undefined;
  }

  /** The tile of each digit of the clock as the picture shows it: held while the street scrolls in, else the clock's. */
  clockPictureTiles(): readonly number[] {
    const tiles = this.clockTiles();

    return tiles.map((tile, digit) => this.heldGlyph(digit) ?? tile);
  }

  /** The ink of the clock's digits as the picture shows it. */
  clockPictureInk(): number {
    return this.heldInk(0) ?? this.clockInk;
  }

  /** The tile of each digit of the clock as shown now (blank tiles before the first write). */
  clockTiles(): readonly number[] {
    return this.clockSeconds === undefined
      ? Array.from({ length: hudLayout.timer.digits }, () => 0)
      : numberTiles(this.clockSeconds, hudLayout.timer.digits);
  }
}
