// One player's panel at a side of the status panel: the turn label, the score, the stage number
// and the lives bar.
import { Screen, type TextPlace } from '../rendering/screen.js';
import type { PlayerName } from '../player-state.js';
import { SCREEN_COLOURS } from '../rendering/drawing.js';
import { numberText } from '../rendering/font.js';
import { LIVES_ROW, SCORE_ROW, TURN_ROW } from './layout.js';
import { PanelLayer, type PanelLook, type PanelPainter } from './panel-painter.js';

/** The stage counter shows this many digits, so the count wraps back to zero after 99. */
export const STAGE_NUMBER_CELLS = 2;

/** A player's panel is this many cells wide; the first player's is at the left edge, the second's at the right. */
const PLAYER_PANEL_WIDTH = 11;
/** Where, within a player's panel, each readout starts. */
const PANEL_OFFSETS = { turn: 3, score: 1, stageOnes: 9, livesRight: 7 } as const;

/** The places of one player's panel, given the column it starts at. */
function playerPanelAt(firstColumn: number): Record<keyof typeof PANEL_OFFSETS, TextPlace> {
  return {
    turn: { column: firstColumn + PANEL_OFFSETS.turn, row: TURN_ROW },
    score: { column: firstColumn + PANEL_OFFSETS.score, row: SCORE_ROW },
    stageOnes: { column: firstColumn + PANEL_OFFSETS.stageOnes, row: SCORE_ROW },
    livesRight: { column: firstColumn + PANEL_OFFSETS.livesRight, row: LIVES_ROW },
  };
}

/** The two player panels by name: the first player's at the left edge, the second's at the right. */
export const PANELS: Readonly<Record<PlayerName, ReturnType<typeof playerPanelAt>>> = {
  first: playerPanelAt(0),
  second: playerPanelAt(Screen.TEXT_GRID.columns - PLAYER_PANEL_WIDTH),
};
export const PANEL_NAMES: readonly PlayerName[] = ['first', 'second'];

/** A score has six decimal places on the panel, as many as `PlayerState` keeps. */
const SCORE_DIGITS = 6;

/** What one player's panel shows; undefined is not drawn (the ground shows there). */
export class PlayerPanel extends PanelLayer {
  /** Whether the turn label ("1UP  S»") is on. */
  turnLabel = false;
  score: number | undefined = undefined;
  lives: number | undefined = undefined;

  /** `stage` gives the stage number the stage card shows in this panel; undefined when it is not this player's. */
  constructor(
    readonly name: PlayerName,
    look: PanelLook,
    private readonly stage: () => number | undefined,
  ) {
    super(look);
  }

  /** The panel is rebuilt blank. */
  clear(): void {
    this.turnLabel = false;
    this.score = undefined;
    this.lives = undefined;
  }

  /** Its turn label, stage number, score and lives bar. */
  protected paint(painter: PanelPainter): void {
    this.drawReadouts(painter);
    this.drawLives(painter);
  }

  private drawReadouts(painter: PanelPainter): void {
    const places = PANELS[this.name];
    const stage = this.stage();

    if (this.turnLabel) {
      const ordinal = PANEL_NAMES.indexOf(this.name) + 1;

      painter.text(places.turn, `${String(ordinal)}UP  S»`, SCREEN_COLOURS.text);
    }

    if (stage !== undefined) {
      painter.text(
        Screen.along(places.stageOnes, 1 - STAGE_NUMBER_CELLS),
        numberText(stage, STAGE_NUMBER_CELLS),
        SCREEN_COLOURS.highlight,
      );
    }

    if (this.score !== undefined) {
      // A score as text: its digits, the leading zeros blank and the last place always shown.
      painter.text(places.score, numberText(this.score, SCORE_DIGITS), SCREEN_COLOURS.highlight);
    }
  }

  /** Its lives bar: one piece a life, ending at its right edge; nothing at no lives. */
  private drawLives(painter: PanelPainter): void {
    const { lives } = this;
    const right = PANELS[this.name].livesRight;

    if (lives === undefined || lives <= 0) {
      return;
    }

    for (let life = 0; life < lives; life++) {
      painter.bar(Screen.along(right, life - lives), 'life');
    }

    painter.bar(right, 'lives-end');
  }
}
