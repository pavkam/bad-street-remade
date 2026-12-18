// The high-score leader's initials, in the place of the second player's turn label in a one-player game.
import { SCREEN_COLOURS } from '../rendering/colour.js';
import type { PanelPainter } from './panel-painter.js';
import { PANELS } from './player-panel.js';

/** The letters of the leader's initials. */
const INITIALS = 3;

/** The line of the best player. */
export class Leader {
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

  /** The initials stand where the second panel has its turn label, and cover it. */
  paint(painter: PanelPainter): void {
    if (this.shown !== undefined) {
      painter.text(`${this.shown.slice(0, INITIALS).padEnd(INITIALS)}    `, {
        ...PANELS.second.turn,
        colour: SCREEN_COLOURS.text,
      });
    }
  }
}
