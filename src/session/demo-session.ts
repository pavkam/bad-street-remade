import type { Button } from '../keyboard/index.js';
import type { DemoPlayer } from './demo-player.js';
import type { SessionOptions } from './index.js';
import { BaseSession } from './base-session.js';

/**
 * The demo ends after this many polls (the same number as the menu's `IDLE_FRAMES_BEFORE_DEMO`: the
 * original went on counting where the menu's count stopped).
 */
const DURATION_POLLS = 160;
/**
 * The table shown when the demo ends polls for a key too. Its countdown, already at zero, then
 * reloads with this and runs down again, so a table left up ends the demo again after this many polls.
 */
const REPEAT_DURATION_POLLS = 255;

/** The demo: nobody's turn and nobody's lives. A scripted player holds the buttons until the time is up. */
export class DemoSession extends BaseSession {
  readonly turn = undefined;
  readonly isDemo = true;
  readonly isTwoPlayerGame = false;
  /**
   * How long the demo, or the table it ends on, still runs: in polls, so a frame of the demo and a wait
   * of the table count alike. See `timeIsUp`.
   */
  private pollsLeft = DURATION_POLLS;

  constructor(
    options: SessionOptions,
    /** Plays one demo after another: the next goes on with the gesture the last was in. */
    private readonly player: DemoPlayer,
  ) {
    super(options, { lives: 0, streetId: options.streetId, stageNumber: 0 });
  }

  override readButtons(): ReadonlySet<Button> {
    return this.player.readButtons();
  }

  /**
   * Counts one poll. A table after the demo's player died goes on with what the demo had left; a table
   * after the time was up has `REPEAT_DURATION_POLLS` of its own.
   */
  override timeIsUp(): boolean {
    if (this.pollsLeft === 0) {
      this.pollsLeft = REPEAT_DURATION_POLLS;

      return false;
    }

    this.pollsLeft--;

    return this.pollsLeft === 0;
  }
}
