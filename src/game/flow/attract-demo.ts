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
   * How long the demo, or the table it ends on, still runs: in polls, one per `checkExit`, so a frame
   * of the demo and a wait of the table count alike. See `timeIsUp`.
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

    if (this.timeIsUp()) {
      await this.finish();

      return 'to-menu';
    }

    return this.game.readFire() ? 'to-menu' : 'continue';
  }

  /**
   * Counts one poll; true when the time is up. The demo has `durationPolls`. A table after the demo's
   * player died goes on with what the demo had left; a table after the time was up has
   * `repeatDurationPolls` of its own.
   */
  private timeIsUp(): boolean {
    if (this.pollsLeft === 0) {
      this.pollsLeft = GameParameters.attractDemo.repeatDurationPolls;

      return false;
    }

    this.pollsLeft--;

    return this.pollsLeft === 0;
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
