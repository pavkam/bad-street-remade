import type { BadstrGame } from '../controller.js';
import { BYTE_MASK } from '../encoding.js';
import { NO_SCORE } from '../session/score-value.js';

/** Scene updates between the high-score table's waits and fire checks after the demo. */
const SCORE_TABLE_WAIT_UPDATES = 3;
/** Waits of that length the table stays up after the demo ends. */
const ATTRACT_EXIT_WAITS = 100;

/** The attract demo: any key or fire leaves it, and its end shows the high-score table. */
export class AttractDemo {
  constructor(private readonly game: BadstrGame) {}

  async checkExit(): Promise<boolean> {
    const state = this.game.components;

    if (state.session.mode.kind !== 'attract') {
      return false;
    }

    if (this.game.pollKey() !== undefined) {
      return true;
    }

    // The original counts this down in a byte: a demo that outlasts its countdown wraps to 255.
    state.session.attractCountdown = (state.session.attractCountdown - 1) & BYTE_MASK;

    if (state.session.attractCountdown === 0) {
      return this.game.finishAttractDemo();
    }

    return this.game.readFire();
  }

  async finish(): Promise<boolean> {
    const state = this.game.components;

    state.session.active.score = NO_SCORE;

    if ((await state.highScores.insertHighScoreAndRequestName(this.game.highScores)).returnToMenu) {
      return true;
    }

    for (let remaining = ATTRACT_EXIT_WAITS; remaining > 0; remaining--) {
      if (
        (await this.game.waitWithSceneUpdates(SCORE_TABLE_WAIT_UPDATES)) ||
        this.game.readFire()
      ) {
        return true;
      }
    }

    return true;
  }
}
