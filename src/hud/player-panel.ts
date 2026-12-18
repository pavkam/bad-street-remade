// One player's panel at a side of the status panel: the turn label, the score, the stage number
// and the lives bar.
import { SCREEN_COLOURS } from '../rendering/colour.js';
import type { PlayerName } from '../session/index.js';
import { LINES, PIECE_WIDTH } from './layout.js';
import { numberText } from './number-text.js';
import type { PanelPainter } from './panel-painter.js';

/** The stage counter shows this many digits, so the count wraps back to zero after 99. */
export const STAGE_NUMBER_PLACES = 2;

/** A player's panel is this wide, in percents of the screen; the first player's is at the left edge, the second's at the right. */
const PANEL_WIDTH = 27.5;
/** Where its parts begin within it; the lives end at theirs. */
const PARTS = { turn: 7.5, score: 2.5, stage: 20, livesEnd: 17.5 } as const;

/** A place on the screen, in percents. */
interface Place {
  readonly x: number;
  readonly top: number;
}

/** The places of the player's panel that begins at `left`. */
function panelAt(left: number): Record<keyof typeof PARTS, Place> {
  return {
    turn: { x: left + PARTS.turn, top: LINES.turn },
    score: { x: left + PARTS.score, top: LINES.score },
    stage: { x: left + PARTS.stage, top: LINES.score },
    livesEnd: { x: left + PARTS.livesEnd, top: LINES.lives },
  };
}

/** The two panels by name. */
export const PANELS: Readonly<Record<PlayerName, ReturnType<typeof panelAt>>> = {
  first: panelAt(0),
  second: panelAt(100 - PANEL_WIDTH),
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
    const { x: end, top } = PANELS[this.name].livesEnd;

    if (lives === undefined || lives <= 0) {
      return;
    }

    for (let life = 0; life < lives; life++) {
      painter.piece('life', end + (life - lives) * PIECE_WIDTH, top);
    }

    painter.piece('lives-end', end, top);
  }
}
