import type { ActorServices } from './actors/actor.js';
import { checkDrawable } from './actors/family-checks.js';
import { AttractDemo } from './lobby/attract-demo.js';
import { StagePlay } from './streets/stage-play.js';
import { TitleMenu } from './lobby/title-menu.js';
import type { GameArtwork, IndexedBitmap } from '../resources.js';
import {
  type GameClock,
  UPDATES_PER_FRAME,
  updatesLeftAfterFrame,
  waitNominalSecondsOrKey,
  waitTimerTickChanges,
} from './clock.js';
import { ButtonSet } from './input/control-button.js';
import { LEAVE_KEY } from './input/controls.js';
import { GameComponents, type GameOptions } from './components.js';
import type { GameKeyboard } from './input/keyboard.js';
import type { HighScoreServices } from './lobby/high-scores.js';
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
  present(picture: IndexedBitmap): void;
  yieldInput(): Promise<void>;
  waitMilliseconds(milliseconds: number): Promise<void>;
  /** Called at each point of the game's loop named by `GameBoundary`; tests watch and steer the run through it. */
  onBoundary?(boundary: GameBoundary, game: BadstrGame): void;
}
/** What a step of the game's loop decides: carry on, or leave for the title menu. */
export type FlowStep = 'continue' | 'to-menu';
/** Thrown to leave the game: the exit key was pressed, or the host stopped it. */
export class GameExit extends Error {
  constructor() {
    super('The game was exited');
  }
}
export class BadstrGame {
  readonly components: GameComponents;
  readonly keyboard: GameKeyboard;
  /** What each actor is given with its update: the controls it reads, leaving its room, redrawing the lives (see ActorServices). */
  readonly actorServices: ActorServices;
  readonly highScores: HighScoreServices;
  private readonly menu = new TitleMenu(this);
  private readonly stagePlay = new StagePlay(this);
  readonly attract = new AttractDemo(this);
  private soundTicks = 0;
  private soundTimerActive = false;
  private stopped = false;
  constructor(
    readonly assets: GameArtwork,
    readonly environment: GameEnvironment,
  ) {
    this.components = new GameComponents({ ...environment, artwork: assets });
    checkDrawable(this.components.families);
    this.keyboard = this.components.keyboard;
    this.actorServices = this.components.actionFrames.createEntityActionServices({
      controls: this.keyboard,
      redrawLives: () => this.components.hud.showActivePlayerLives(),
    });
    this.highScores = {
      renderFrame: () => this.renderFrame(),
      beginScreen: () => this.components.beginScreen(),
      waitWithSceneUpdates: (delay) => this.waitWithSceneUpdates(delay),
      checkAttractExit: () => this.attract.checkExit(),
      pollKey: () => this.pollKey(),
      readNameKey: () => {
        this.boundary('high-score.key');

        return this.pollKey();
      },
      readFire: () => this.readFire(),
      yieldInput: () => environment.yieldInput(),
    };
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
    const polled = this.keyboard.pollKeys(this.environment.speaker);

    if (this.stopped || polled.exited) {
      throw new GameExit();
    }

    return polled.key;
  }

  readFire(): boolean {
    return this.components.input.pollFire(this.keyboard);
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
        await waitTimerTickChanges(this.environment.clock, 1);
      }

      renderer.endShake();
    }

    // The frame is paced, then the updates it stood for pass on the stage clock.
    await this.components.timing.paceGameFrame(this.environment.clock);
    this.components.session.clock.advance(UPDATES_PER_FRAME);
    this.serviceSoundTimer();
    this.environment.present(renderer.picture);
    this.boundary('frame.after');
  }

  /** Draw frames until the updates are covered (at least one frame, even for none). */
  async renderFramesFor(updates: number): Promise<void> {
    let remaining = updates;

    do {
      await this.renderFrame();
      remaining = updatesLeftAfterFrame(remaining);
    } while (remaining !== 0);
  }

  /** Draw frames for the updates, polling for the key that leaves; 'to-menu' when it was pressed. */
  async waitWithSceneUpdates(delay: number): Promise<FlowStep> {
    let remaining = delay;

    do {
      if (this.pollKey() === LEAVE_KEY) {
        return 'to-menu';
      }

      await this.renderFrame();
      remaining = updatesLeftAfterFrame(remaining);
    } while (remaining !== 0);

    return 'continue';
  }

  /** Present bundled opening artwork in the original order before entering the menu loop. */
  async run(): Promise<void> {
    const state = this.components;

    state.input.heldButtons = ButtonSet.none;
    this.environment.present(this.assets.splash);
    await waitNominalSecondsOrKey(
      this.environment.clock,
      GameParameters.startup.splashSeconds,
      () => this.pollKey(),
    );
    this.soundTicks = this.environment.clock.readTick();
    this.soundTimerActive = true;

    state.audio.playMusic();
    this.environment.present(this.assets.title);
    await waitNominalSecondsOrKey(this.environment.clock, GameParameters.startup.titleSeconds, () =>
      this.pollKey(),
    );
    state.audio.playMusic();
    await this.runSessionLoop();
  }

  async runSessionLoop(): Promise<void> {
    const state = this.components;

    this.prepareFirstMenu();

    for (;;) {
      state.response.clear();
      state.beginScreen();
      state.response.holdStreetEdge();
      state.hud.resetClockFlash();
      state.audio.playMusic();
      const choice = await this.menu.run();

      if (choice.kind === 'attract') {
        this.attract.begin();
      }

      state.startGame(choice);
      await this.stagePlay.playStages();
    }
  }

  /**
   * The first menu stands under the status panel of a new game for one player: full lives, no points,
   * the best score. Every later menu has the panel the game or the demo before it left.
   */
  private prepareFirstMenu(): void {
    const state = this.components;

    state.beginScreen();
    state.response.holdStreetEdge();
    state.hudShown.reset();
    state.session.offerOpeningStreets();
    state.startGame({ kind: 'players', count: 1 });
  }
}
