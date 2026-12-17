import type { ActorServices } from './actors/actor.js';
import { checkDrawable } from './actors/family-checks.js';
import { Demo } from './lobby/demo.js';
import { StagePlay } from './streets/stage-play.js';
import { Lobby } from './lobby/lobby.js';
import type { Bitmap } from './rendering/drawing.js';
import type { GameArtwork } from './rendering/renderer.js';
import { type GameKeyboard, LEAVE_KEY } from './keyboard.js';
import { GameComponents, type GameOptions } from './components.js';
import { HighScoreScreen } from './lobby/high-scores.js';
import type { GameSpeaker } from './audio/speaker.js';
import { GameParameters } from './parameters.js';

/**
 * The points of the game's loop that tests and tools can observe through `onBoundary`: to press keys,
 * stop at a frame or take a picture there. The game never reads one, and without an observer it
 * behaves the same.
 */
export type GameBoundary =
  | 'frame.before'
  | 'frame.after'
  | 'menu.enter'
  | 'menu.ready'
  | 'stage.setup'
  | 'stage.enter'
  | 'stage.frame.after'
  | 'high-score.key';

/** The host's clock, which never goes back: `clock.framesPerSecond` ticks a second, one a frame. */
export interface GameClock {
  readTick(): number;
  /** Waits until the clock shows another tick than `previous`. */
  waitForNextTick(previous: number): Promise<number>;
}

/**
 * The game's loop. `BadstrGame` runs the title, the menu, the stages and the demo on a `GameEnvironment`
 * (clock, speaker, picture, waits) that the host provides: `BrowserGame` in src/game.ts in the page, a
 * scripted one in tests. The menu and the demo (./lobby/) and the stage (./streets/stage-play.ts) play one part each; the state
 * they share is in `GameComponents`. Each of them takes `BadstrGame` as a `Pick` of the members it uses (its
 * `...Context` type), so what it needs of the game is listed at the top of its file; the list is a
 * statement of need, not a second interface to implement.
 */
export interface GameEnvironment extends Omit<GameOptions, 'artwork'> {
  clock: GameClock;
  speaker: GameSpeaker;
  /** Show a picture. */
  present(picture: Bitmap): void;
  yieldInput(): Promise<void>;
  waitMilliseconds(milliseconds: number): Promise<void>;
  /** Called at each point of the game's loop named by `GameBoundary`; tests watch and steer the run through it. */
  onBoundary?(boundary: GameBoundary, game: BadstrGame): void;
}
/** What a step of the game's loop decides: carry on, or leave for the title menu. */
export type FlowStep = 'continue' | 'to-menu';
/** Thrown to leave the game: the host stopped it. */
export class GameExit extends Error {
  constructor() {
    super('The game was exited');
  }
}
export class BadstrGame {
  readonly components: GameComponents;
  readonly keyboard: GameKeyboard;
  /** What each actor is given with its update: leaving its room, redrawing the lives (see ActorServices). */
  readonly actorServices: ActorServices;
  readonly lobby = new Lobby(this);
  private readonly stagePlay = new StagePlay(this);
  readonly demo = new Demo(this);
  readonly highScoreScreen = new HighScoreScreen(this);
  private soundTicks = 0;
  private soundTimerActive = false;
  private stopped = false;
  /** The tick the next frame is due on. */
  private nextFrameTick = 1;
  constructor(
    readonly assets: GameArtwork,
    readonly environment: GameEnvironment,
  ) {
    this.components = new GameComponents({ ...environment, artwork: assets });
    checkDrawable(this.components.families);
    this.keyboard = this.components.keyboard;
    this.actorServices = this.components.actionFrames.createServices({
      redrawLives: () => this.components.hud.showActivePlayerLives(),
    });
  }

  /** Tells the environment's observer (tests and tools; the game never reads it) where the loop is. */
  boundary(boundary: GameBoundary): void {
    this.environment.onBoundary?.(boundary, this);
  }

  /** Each logical timer tick advances two sequence steps and one speaker mix. */
  serviceSoundTimer(): void {
    const tick = this.environment.clock.readTick();

    if (!this.soundTimerActive || this.stopped) {
      this.soundTicks = tick;

      return;
    }

    while (this.soundTicks < tick) {
      this.soundTicks++;

      this.components.audio.tick(this.environment.speaker);
    }
  }

  pollKey(): string | undefined {
    this.serviceSoundTimer();
    const key = this.keyboard.pollKeys(this.environment.speaker);

    if (this.stopped) {
      throw new GameExit();
    }

    return key;
  }

  readFire(): boolean {
    return this.components.input.poll().attack;
  }

  stop(): void {
    this.stopped = true;
    this.environment.speaker.silence();
  }

  async renderFrame(): Promise<void> {
    if (this.stopped) {
      throw new GameExit();
    }

    this.serviceSoundTimer();
    this.boundary('frame.before');
    const { streetRun, renderer, response } = this.components;

    streetRun.update();
    renderer.render();

    // A requested shake runs once, with its noise burst (or, with the sound off, one tick).
    if (response.takeShake()) {
      renderer.beginShake();
      this.environment.present(renderer.picture);

      if (this.components.audio.soundEnabled) {
        const { milliseconds } = GameParameters.audio.impact;

        this.environment.speaker.playNoise(milliseconds);
        await this.environment.waitMilliseconds(milliseconds);
      } else {
        await this.waitTick();
      }

      renderer.endShake();
    }

    await this.waitUntilFrameIsDue();
    this.components.session.clock.passFrame();
    this.serviceSoundTimer();
    this.environment.present(renderer.picture);
    this.boundary('frame.after');
  }

  /** Waits for the clock's next tick. */
  async waitTick(): Promise<void> {
    const { clock } = this.environment;

    await clock.waitForNextTick(clock.readTick());
  }

  /**
   * Every rule of the game counts frames, so this sets its speed: one frame a tick. A frame that is late
   * is not waited for, so the game catches up; far behind (a paused tab), it goes on from where it is.
   */
  private async waitUntilFrameIsDue(): Promise<void> {
    const tick = this.environment.clock.readTick();

    if (tick < this.nextFrameTick) {
      await this.waitTick();
    } else if (tick - this.nextFrameTick >= GameParameters.clock.maxFramesBehind) {
      this.nextFrameTick = tick;
    }

    this.nextFrameTick++;
  }

  /** Draws this many frames, polling before each for the key that leaves; 'to-menu' when it was pressed. */
  async waitFrames(frames: number): Promise<FlowStep> {
    for (let left = frames; left > 0; left--) {
      if (this.pollKey() === LEAVE_KEY) {
        return 'to-menu';
      }

      await this.renderFrame();
    }

    return 'continue';
  }

  /** From here on the music and the cues follow the clock. */
  startSoundTimer(): void {
    this.soundTicks = this.environment.clock.readTick();
    this.soundTimerActive = true;
  }

  /** The opening, then for as long as the page wants it: the lobby, and what was chosen there. */
  async run(): Promise<void> {
    await this.lobby.open();

    for (;;) {
      this.components.startGame(await this.lobby.choose());
      await this.stagePlay.playStages();
    }
  }
}
