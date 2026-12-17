// One player's panel at a side of the status panel: the turn label, the score, the stage number
// and the lives bar.
import { SCREEN_COLOURS } from '../artwork/colours.js';
import type { PlayerName } from '../session/index.js';
import { LINES, PIECE_WIDTH } from './layout.js';
import { numberText } from './number-text.js';
import type { PanelPainter } from './panel-painter.js';

/** The stage counter shows this many digits, so the count wraps back to zero after 99. */
export const STAGE_NUMBER_PLACES = 2;

/** The places of a player's panel that begins at `left`, in percents of the screen; the lives end at theirs. */
function panelAt(left: number) {
  return {
    turn: { x: left + 7.5, top: LINES.turn },
    score: { x: left + 2.5, top: LINES.score },
    stage: { x: left + 20, top: LINES.score },
    livesEnd: left + 17.5,
  };
}

/** The two panels: the first player's at the left edge, the second's at the right. */
export const PANELS: Readonly<Record<PlayerName, ReturnType<typeof panelAt>>> = {
  first: panelAt(0),
  second: panelAt(72.5),
};
export const PANEL_NAMES: readonly PlayerName[] = ['first', 'second'];

/** A score has six decimal places on the panel, as many as `Player` keeps. */
const SCORE_DIGITS = 6;

/** What one player's panel shows; undefined is not drawn (the ground shows there). */
export class PlayerPanel {
  /** Whether the turn label ("1UP  S»") is on. */
  turnLabel = false;
  score: number | undefined = undefined;
  lives: number | undefined = undefined;

  /** `stage` gives the stage number the stage card shows in this panel; undefined when it is not this player's. */
  constructor(
    readonly name: PlayerName,
    private readonly stage: () => number | undefined,
  ) {}

  /** The panel is rebuilt blank. */
  clear(): void {
    this.turnLabel = false;
    this.score = undefined;
    this.lives = undefined;
  }

  /** Its turn label, stage number, score and lives bar. */
  paint(painter: PanelPainter): void {
    this.drawReadouts(painter);
    this.drawLives(painter);
  }

  private drawReadouts(painter: PanelPainter): void {
    const places = PANELS[this.name];
    const stage = this.stage();

    if (this.turnLabel) {
      const ordinal = PANEL_NAMES.indexOf(this.name) + 1;

      painter.text(`${String(ordinal)}UP  S»`, { ...places.turn, colour: SCREEN_COLOURS.text });
    }

    if (stage !== undefined) {
      painter.text(numberText(stage, STAGE_NUMBER_PLACES), {
        ...places.stage,
        colour: SCREEN_COLOURS.highlight,
      });
    }

    if (this.score !== undefined) {
      // A score as text: its digits, the leading zeros blank and the last place always shown.
      painter.text(numberText(this.score, SCORE_DIGITS), {
        ...places.score,
        colour: SCREEN_COLOURS.highlight,
      });
    }
  }

  /** Its lives bar: one piece a life, ending at its right edge; nothing at no lives. */
  private drawLives(painter: PanelPainter): void {
    const { lives } = this;
    const end = PANELS[this.name].livesEnd;

    if (lives === undefined || lives <= 0) {
      return;
    }

    for (let life = 0; life < lives; life++) {
      painter.piece('life', end + (life - lives) * PIECE_WIDTH, LINES.lives);
    }

    painter.piece('lives-end', end, LINES.lives);
  }
}
