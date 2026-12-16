import type { PlayerOrdinal } from '../session/player-ordinal.js';
import { numberTiles } from './font.js';
import type { Score } from '../session/score-value.js';
import { hudInk, hudLayout } from './hud-layout.js';

/**
 * A stamina gauge as drawn: its frame (every segment filled, closed by the end cap), then the segments
 * filled. The ink of the segments outlasts the frame (a cleared gauge keeps it; a rebuilt panel has
 * none, undefined), and the redraws ask for what changed against it.
 */
export interface GaugeValue {
  framed: boolean;
  filled: number | undefined;
}

/** How a gauge segment shows: filled, depleted, or not at all (no frame is drawn). */
export type SegmentState = 'filled' | 'depleted' | 'empty';

/** What each of a gauge's segments shows for a value. */
export function gaugeSegments(gauge: GaugeValue): SegmentState[] {
  return Array.from({ length: hudLayout.stamina.segments }, (_, segment) => {
    if (!gauge.framed) {
      return 'empty';
    }

    return segment < (gauge.filled ?? 0) ? 'filled' : 'depleted';
  });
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
  /** Whether each panel (first, second) shows its turn label; a label drawn for no panel shows on neither. */
  turnLabels: [boolean, boolean] = [false, false];
  /** Whether a turn label stands on the unassigned indicator (a player with no panel drew one). */
  unassignedTurn = false;

  /** Whether the panel's fixed words (TIME, PLAYER) are on it: from the panel's first build. */
  labelsBuilt = false;
  /** The player's stamina gauge: whether its frame is drawn and how many segments are filled. */
  playerGauge: GaugeValue = { framed: false, filled: undefined };
  /** The opponent's stamina gauge, as the game last drew it. */
  opponentGauge: GaugeValue = { framed: false, filled: undefined };
  /**
   * What the opponent's gauge segments show in the picture, which lags the gauge above (rule
   * picture-holds-cells, see `RepaintBox`).
   */
  readonly opponentShown: SegmentState[] = gaugeSegments({ framed: false, filled: undefined });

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
    this.playerGauge = { framed: false, filled: undefined };
    this.opponentGauge = { framed: false, filled: undefined };
    this.scores = [undefined, undefined];
    this.lives = [undefined, undefined];
    this.leaderName = undefined;
    this.clockSeconds = undefined;
    this.clockInk = hudInk.blank;
    this.entryReading = undefined;
    this.stageNumber = undefined;
    this.turnLabels = [false, false];
    this.unassignedTurn = false;
  }

  /** A stage entry begins: the picture keeps the clock's reading and ink as they stand now until the street is in. */
  holdReading(): void {
    this.entryReading = { seconds: this.clockSeconds, ink: this.clockInk };
  }

  /** The street has scrolled in: the picture follows the clock again. */
  releaseReading(): void {
    this.entryReading = undefined;
  }

  /** The clock as the picture shows it: its reading and ink, held while the street scrolls in. */
  clockReading(): { seconds: number | undefined; ink: number } {
    return this.entryReading ?? { seconds: this.clockSeconds, ink: this.clockInk };
  }

  /** The tile of each digit of the clock as shown now (blank tiles before the first write). */
  clockTiles(): readonly number[] {
    return this.clockSeconds === undefined
      ? Array.from({ length: hudLayout.timer.digits }, () => 0)
      : numberTiles(this.clockSeconds, hudLayout.timer.digits);
  }
}
