import type { FlowStep } from '../game/index.js';
import type { Game } from '../game/game.js';

/** The demo's score table checks for a key this many times before the demo restarts. */
const EXIT_WAITS = 100;

/** How the demo is left: any key or fire ends it, and its own end shows the high-score table. */
export class Demo {
  constructor(private readonly game: Game) {}

  /**
   * One poll of the demo (or of its table): 'to-menu' once a key or fire has left it or its time ran
   * out and the table was shown. Outside the demo it does nothing.
   */
  async checkExit(): Promise<FlowStep> {
    const { session } = this.game;

    if (!session.isDemo) {
      return 'continue';
    }

    if (this.game.pollKey() !== undefined) {
      return 'to-menu';
    }

    if (session.timeIsUp()) {
      await this.finish();

      return 'to-menu';
    }

    return this.game.readFire() ? 'to-menu' : 'continue';
  }

  /** End the demo: show the high-score table and wait for a key. */
  async finish(): Promise<void> {
    // The demo's points are nobody's: its table ranks nothing.
    if ((await this.game.highScoreScreen.run(undefined)) === 'to-menu') {
      return;
    }

    for (let remaining = EXIT_WAITS; remaining > 0; remaining--) {
      if ((await this.game.waitFrames(1)) === 'to-menu' || this.game.readFire()) {
        return;
      }
    }
  }
}
