// The high-score leader's initials, on the second player's turn cells in a one-player game.
import { SCREEN_COLOURS } from '../rendering/drawing.js';
import { PANELS } from './player-panel.js';
import { PanelLayer, type PanelPainter } from './panel-painter.js';

/** The letters of the leader's initials. */
const INITIALS = 3;

export class Leader extends PanelLayer {
  /** The initials the line gets; "TOP" until a score is on the table. */
  initials = 'TOP';
  /** The initials as the panel shows them; undefined while the line is not drawn. */
  shown: string | undefined = undefined;

  /** The line shows the leader of the table; a table with no score keeps the initials it had. */
  show(leader: { readonly name: string; readonly score: number }): void {
    if (leader.score !== 0) {
      this.initials = leader.name;
    }

    this.shown = this.initials;
  }

  hide(): void {
    this.shown = undefined;
  }

  /** The initials stand on the second panel's turn cells and cover its label. */
  protected paint(painter: PanelPainter): void {
    if (this.shown !== undefined) {
      painter.text(
        PANELS.second.turn,
        `${this.shown.slice(0, INITIALS).padEnd(INITIALS)}    `,
        SCREEN_COLOURS.text,
      );
    }
  }
}
