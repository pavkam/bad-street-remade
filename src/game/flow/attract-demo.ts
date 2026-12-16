import type { BadstrGame } from '../controller.js';
import type { GameComponents } from '../components.js';
import { GameParameters } from '../parameters.js';
import type { FlowStep } from '../session/players.js';

/** What the attract demo needs of the game: its waits and key polling, and the session and high-score tables. */
type AttractDemoContext = Pick<
  BadstrGame,
  'readFire' | 'waitWithSceneUpdates' | 'pollKey' | 'highScores'
> & {
  readonly components: Pick<GameComponents, 'session' | 'highScores'>;
};

/** The attract demo: any key or fire leaves it, and its end shows the high-score table. */
export class AttractDemo {
  /**
   * Polls the demo has left, set by its start and counted down by each exit check. The high-score
   * table the demo ends on keeps counting the same value: from what is left when the demo's player
   * died, or, from 0, reloaded to `attractDemo.repeatDurationPolls`.
   */
  private pollsLeft = 0;

  constructor(private readonly game: AttractDemoContext) {}

  /** The demo starts: it runs for its own length. */
  begin(): void {
    this.pollsLeft = GameParameters.attractDemo.durationPolls;
  }

  /**
   * One poll of the demo (or of its table): 'to-menu' once a key or fire has left it or its polls ran
   * out and the table was shown. Outside the demo it does nothing.
   */
  async checkExit(): Promise<FlowStep> {
    const state = this.game.components;

    if (!state.session.isDemo) {
      return 'continue';
    }

    if (this.game.pollKey() !== undefined) {
      return 'to-menu';
    }

    // Once the polls have run out the high-score table keeps polling: it reloads and counts down again.
    this.pollsLeft =
      this.pollsLeft === 0 ? GameParameters.attractDemo.repeatDurationPolls : this.pollsLeft - 1;

    if (this.pollsLeft === 0) {
      await this.finish();

      return 'to-menu';
    }

    return this.game.readFire() ? 'to-menu' : 'continue';
  }

  /** End the demo: show the high-score table and wait for a key. */
  async finish(): Promise<void> {
    const state = this.game.components;

    // The demo's points are nobody's: its table ranks nothing.
    if (
      (await state.highScores.runHighScoreScreen(this.game.highScores, undefined)).step ===
      'to-menu'
    ) {
      return;
    }

    for (let remaining = GameParameters.attractDemo.exitWaits; remaining > 0; remaining--) {
      if (
        (await this.game.waitWithSceneUpdates(GameParameters.highScores.waitUpdates)) ===
          'to-menu' ||
        this.game.readFire()
      ) {
        return;
      }
    }
  }
}
