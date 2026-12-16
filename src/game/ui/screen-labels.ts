/**
 * The three values the screen's live glyphs show (see screen-text.ts): the player whose turn it is, the
 * stage number and the leader's initials. The HUD and the scene set-up write them and the text
 * drawing reads them, so the table of high scores, the HUD and the scene need not know each other.
 */
export class ScreenLabels {
  /** The player the "nUP  S" label names. */
  turnPlayer = 1;
  /** The stage number the "STAGE nn" label shows. */
  labelledStageNumber = 0;
  /** The street the menu shows as chosen, counted from zero (the menu numbers streets from one). */
  menuStreet = 0;
  /** The player count the menu shows as chosen; "PLAYER" takes an S unless it is one. */
  menuPlayers = 1;
  /** The leader's initials; "TOP" until a score is on the table. */
  leaderName = 'TOP';
}
