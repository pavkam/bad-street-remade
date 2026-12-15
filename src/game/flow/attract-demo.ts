import type { BadstrGame } from '../controller.js';
import type { GameComponents } from '../components.js';
import { GameParameters } from '../parameters.js';
import { NO_SCORE } from '../session/score-value.js';

/** What the attract demo needs of the game: its waits and key polling, and the session and high-score tables. */
export type AttractDemoContext = Pick<
  BadstrGame,
  'readFire' | 'waitWithSceneUpdates' | 'pollKey' | 'highScores' | 'finishAttractDemo'
> & {
  readonly components: Pick<GameComponents, 'session' | 'highScores'>;
};

/** The attract demo: any key or fire leaves it, and its end shows the high-score table. */
export class AttractDemo {
  constructor(private readonly game: AttractDemoContext) {}

  async checkExit(): Promise<boolean> {
    const state = this.game.components;

    if (state.session.mode.kind !== 'attract') {
      return false;
    }

    if (this.game.pollKey() !== undefined) {
      return true;
    }

    // Once the countdown has expired the high-score table keeps polling: it reloads and counts down again.
    state.session.attractCountdown =
      state.session.attractCountdown === 0
        ? GameParameters.attractDemo.repeatDurationPolls
        : state.session.attractCountdown - 1;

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

    for (let remaining = GameParameters.attractDemo.exitWaits; remaining > 0; remaining--) {
      if (
        (await this.game.waitWithSceneUpdates(GameParameters.highScores.waitUpdates)) ||
        this.game.readFire()
      ) {
        return true;
      }
    }

    return true;
  }
}
