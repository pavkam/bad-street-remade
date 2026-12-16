import type { PlayerOrdinal } from '../session/player-ordinal.js';
import { numberText } from './font.js';
import type { Score } from '../session/score-value.js';
import { hudLayout, type PanelName } from './hud-layout.js';

/** What one player's panel shows: its turn label, its score and its lives bar (undefined while not drawn). */
interface PanelShown {
  turnLabel: boolean;
  score: Score | undefined;
  lives: number | undefined;
}

const blankPanel = (): PanelShown => ({ turnLabel: false, score: undefined, lives: undefined });

/**
 * What the status panel shows of the clock, kept as values: the seconds on the digits and the ink they
 * are drawn in. The panel asks this record where it used to read its own tile cells back, so what the
 * clock does (writing only the digits that change, blinking, copying its digits to the time bonus line)
 * no longer depends on what another screen left in those cells.
 */
export class HudShown {
  /** The seconds on the clock's digits; undefined while the digits are blank (before the first write). */
  clockSeconds: number | undefined = undefined;
  /** Whether the clock's digits are dark, drawn in the background colour (the low-time warning alternates it). */
  clockDark = false;

  /**
   * Rule clock-waits-for-street. A stage starts the clock at its full time while the street scrolls
   * in, and the picture keeps showing what the clock showed until the street has scrolled in: at the
   * first start 0, after a cleared stage the seconds that were left, after a lost life or at a
   * checkpoint start the seconds on the clock when the life was lost; the new time appears when the
   * entry ends. The reading held for that time; undefined when the picture follows the clock.
   */
  private entryReading: { seconds: number | undefined; dark: boolean } | undefined = undefined;

  /**
   * The stage number the panels show: whose panel carries it (a player without a panel has the
   * unassigned indicator) and the number; the other player's panel is blank. Undefined while no
   * stage number is shown (the panel was just built, or the demo plays, which draws none).
   */
  stageNumber: { player: PlayerOrdinal; number: number } | undefined = undefined;
  /** Whether a turn label stands on the unassigned indicator (a player with no panel drew one). */
  unassignedTurn = false;

  /** Whether the panel's fixed words (TIME, PLAYER) are on it: from the panel's first build. */
  labelsBuilt = false;
  /** The stamina the player's gauge shows (segments filled); undefined while no gauge is shown. */
  playerGauge: number | undefined = undefined;
  /** The stamina the opponent's gauge shows, and with it the label before it; undefined while neither is shown. */
  opponentGauge: number | undefined = undefined;

  /** What each player's panel shows (a score appears when it is drawn, not when it is counted). */
  panels: Record<PanelName, PanelShown> = { first: blankPanel(), second: blankPanel() };
  /** The leader's initials as the panel shows them; undefined while the leader's line is not drawn. */
  leaderName: string | undefined = undefined;

  /** The status panel is rebuilt: its words are on it, the clock is blank and lit. */
  reset(): void {
    this.labelsBuilt = true;
    this.playerGauge = undefined;
    this.opponentGauge = undefined;
    this.panels = { first: blankPanel(), second: blankPanel() };
    this.leaderName = undefined;
    this.clockSeconds = undefined;
    this.clockDark = false;
    this.entryReading = undefined;
    this.stageNumber = undefined;
    this.unassignedTurn = false;
  }

  /** A stage entry begins: the picture keeps the clock's reading as it stands now until the street is in. */
  holdReading(): void {
    this.entryReading = { seconds: this.clockSeconds, dark: this.clockDark };
  }

  /** The street has scrolled in: the picture follows the clock again. */
  releaseReading(): void {
    this.entryReading = undefined;
  }

  /** The clock as the picture shows it: its reading, held while the street scrolls in. */
  clockReading(): { seconds: number | undefined; dark: boolean } {
    return this.entryReading ?? { seconds: this.clockSeconds, dark: this.clockDark };
  }

  /** The clock's digits as the picture shows them now: blank before the first write. */
  clockText(): string {
    const { seconds } = this.clockReading();

    return seconds === undefined
      ? ' '.repeat(hudLayout.timer.digits)
      : numberText(seconds, hudLayout.timer.digits);
  }
}
