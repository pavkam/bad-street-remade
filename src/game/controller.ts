import { type ActorFamily, FAMILIES } from './actors/families.js';
import { AttractDemo } from './flow/attract-demo.js';
import { StagePlay } from './flow/stage-play.js';
import { TitleMenu } from './flow/title-menu.js';
import { placeTitlePicture } from './rendering/opening-picture.js';
import { type RandomInteger, randomInteger } from './random.js';
import { type GameArtwork, type IndexedBitmap, spritesWithPictures } from '../resources.js';
import { UPDATES_PER_FRAME } from './units.js';
import { GameBoundary } from './boundary.js';
import { ButtonSet } from './input/control-button.js';

import type { StreetRegistry } from './streets/registry.js';
import { resetSessionWorkspace } from './session/reset.js';
import { GameComponents } from './components.js';
import type { GameKeyboard } from './input/keyboard.js';
import { createVideoBuffers, type VideoBuffers } from './rendering/video-buffers.js';
import type { DisplayProfile, Presentation } from './rendering/video-format.js';
import type { SceneFrameEnvironment } from './rendering/scene/frame.js';
import type { InvalidateTiles } from './rendering/tiles.js';
import type { HighScoreServices } from './session/high-scores.js';
import type { GameSpeaker } from './audio/speaker.js';
import { GameParameters } from './parameters.js';
import {
  type GameClock,
  updatesLeftAfterFrame,
  waitNominalSecondsOrKey,
  waitTimerTickChanges,
} from './clock.js';

/**
 * The game's loop. `BadstrGame` runs the title, the menu, the stages and the demo on a `GameEnvironment`
 * (clock, speaker, picture, waits) that the host provides: `BrowserGame` in src/game.ts in the page, a
 * scripted one in tests. The flow classes in ./flow/ play one part each (menu, stage, demo); the state they
 * share is in `GameComponents`. Each flow class takes `BadstrGame` as a `Pick` of the members it uses (its
 * `...Context` type), so what it needs of the game is listed at the top of its file; the list is a
 * statement of need, not a second interface to implement.
 */
export interface GameEnvironment {
  /** The streets to play; the original ten when absent. */
  readonly streets?: StreetRegistry;
  /** The families of actors to play; the original's when absent. */
  readonly families?: readonly ActorFamily[] | undefined;
  randomInteger?: RandomInteger;
  graphics?: DisplayProfile;
  clock: GameClock;
  speaker: GameSpeaker;
  /** Show a picture; `null` is the profile before a renderer has chosen one, which shows nothing. */
  present(video: Uint8Array, presentation: Presentation | null): void;
  yieldInput(): Promise<void>;
  waitMilliseconds(milliseconds: number): Promise<void>;
  /** Called at each point of the game's loop named by `GameBoundary`; tests watch and steer the run through it. */
  onBoundary?(boundary: GameBoundary, game: BadstrGame): void;
}
/** Thrown to leave the game: the exit key was pressed, or the host stopped it. */
export class GameExit extends Error {
  constructor() {
    super('The game was exited');
  }
}
export class BadstrGame {
  readonly components: GameComponents;
  readonly buffers: VideoBuffers;
  readonly keyboard: GameKeyboard;
  readonly actions;
  readonly frameEnvironment: SceneFrameEnvironment;
  readonly highScores: HighScoreServices;
  private readonly menu = new TitleMenu(this);
  private readonly stagePlay = new StagePlay(this);
  readonly attract = new AttractDemo(this);
  private soundTicks = 0;
  private soundTimerActive = false;
  private stopped = false;
  /** Every pose's picture: the shipped ones and those the game's families bring. */
  private readonly sprites: ReadonlyMap<string, IndexedBitmap>;
  constructor(
    readonly assets: GameArtwork,
    readonly environment: GameEnvironment,
  ) {
    this.buffers = createVideoBuffers(environment.graphics ?? 'cga');
    this.components = new GameComponents(environment.randomInteger ?? randomInteger, {
      streets: environment.streets,
      families: environment.families,
    });
    this.sprites = spritesWithPictures(assets.sprites, environment.families ?? FAMILIES);
    this.keyboard = this.components.keyboard;
    this.actions = this.components.actionFrames.createEntityActionServices({
      controls: this.keyboard,
      redrawLives: () => this.components.hud.drawActivePlayerLives(this.invalidateTiles),
    });
    this.frameEnvironment = {
      present: () => environment.present(this.buffers.video, this.components.renderer.profile),
    };
    this.highScores = {
      invalidate: this.invalidateTiles,
      renderFrame: () => this.renderFrame(),
      loadScene: (color) =>
        this.components.scenes.loadSceneResourceAndResetViewport(color, this.invalidateTiles),
      waitWithSceneUpdates: (delay) => this.waitWithSceneUpdates(delay),
      checkAttractExit: () => this.attract.checkExit(),
      pollKey: () => this.pollKey(),
      readNameKey: () => {
        this.boundary(GameBoundary.HighScoreKey);

        return this.pollKey();
      },
      readFire: () => this.readFire(),
      yieldInput: () => environment.yieldInput(),
    };
  }

  // Dirty rectangles are accumulated here; rendering happens at the next scene frame.
  readonly invalidateTiles: InvalidateTiles = (rectangle) => {
    this.components.renderer.setCurrentRectangle(rectangle);
    this.components.scene.includeCurrentRectangleInBounds(this.components.renderer.pendingBounds);
  };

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
    const result = this.keyboard.pollKeys(this.environment.speaker);

    if (this.stopped || result.exited) {
      throw new GameExit();
    }

    return result.key;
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
    this.boundary(GameBoundary.FrameBefore);
    this.components.scene.renderEntityScene(this.sprites, this.buffers);

    // A requested shake runs once, with its noise burst (or, with the sound off, one tick).
    if (this.components.renderer.response.takeShake()) {
      this.components.scene.beginShake(this.buffers, this.frameEnvironment);

      if (this.components.audio.soundEnabled) {
        const duration = this.components.speaker.playNoiseBurst(this.environment.speaker);

        await this.environment.waitMilliseconds(duration);
      } else {
        await waitTimerTickChanges(this.environment.clock, 1);
      }

      this.components.scene.endShake(this.buffers);
    }

    // The frame is paced, then the updates it stood for pass on the stage clock.
    await this.components.timing.paceGameFrame(this.environment.clock);
    this.components.session.advanceStageClock(UPDATES_PER_FRAME);
    this.serviceSoundTimer();
    this.environment.present(this.buffers.video, this.components.renderer.profile);
    this.boundary(GameBoundary.FrameAfter);
  }

  /** Draw frames until the updates are covered (at least one frame, even for none). */
  async renderFramesFor(updates: number): Promise<void> {
    let remaining = updates;

    do {
      await this.renderFrame();
      remaining = updatesLeftAfterFrame(remaining);
    } while (remaining !== 0);
  }

  /** Draw frames for the updates, polling for the key that skips the wait; whether it was pressed. */
  async waitWithSceneUpdates(delay: number): Promise<boolean> {
    let remaining = delay;

    do {
      if (this.pollKey() === '1') {
        return true;
      }

      await this.renderFrame();
      remaining = updatesLeftAfterFrame(remaining);
    } while (remaining !== 0);

    return false;
  }

  /** Present bundled opening artwork in the original order before entering the menu loop. */
  async run(): Promise<void> {
    const state = this.components;

    state.input.heldButtons = ButtonSet.none;
    this.environment.present(this.assets.splash, 'splash');
    await waitNominalSecondsOrKey(
      this.environment.clock,
      GameParameters.startup.splashSeconds,
      () => this.pollKey(),
    );
    this.soundTicks = this.environment.clock.readTick();
    this.soundTimerActive = true;

    if (this.buffers.kind === 'ega') {
      state.ega.initializeEgaVideoWorkBuffers(this.buffers);
    } else {
      state.cga.initializeCgaVideoWorkBuffers();
    }

    placeTitlePicture(this.assets.title[this.buffers.kind], this.buffers);
    state.audio.playMusic();
    this.environment.present(this.buffers.video, state.renderer.profile);
    await waitNominalSecondsOrKey(this.environment.clock, GameParameters.startup.titleSeconds, () =>
      this.pollKey(),
    );
    state.renderer.glyphs = this.assets.glyphs;
    state.audio.playMusic();
    await this.runSessionLoop();
  }

  async runSessionLoop(): Promise<void> {
    const state = this.components;

    this.prepareSessionScreen();

    for (;;) {
      state.renderer.response.clear();
      state.renderer.response.holdStreetEdge();
      state.hud.markTimerTileCellsDirty();
      state.audio.playMusic();
      await this.menu.run();
      state.hud.initializePlayerSessionState(this.invalidateTiles);
      await this.stagePlay.playStages();
    }
  }

  private prepareSessionScreen(): void {
    const state = this.components;

    state.renderer.renderingEnabled = false;
    state.scenes.prepareStageBackdrop(this.invalidateTiles);
    resetSessionWorkspace(state);
    state.renderer.response.holdStreetEdge();
    state.session.offerOpeningStreets();
    state.session.playerCount = 1;
    state.scenes.resetSceneRendererState();
    state.scenes.initializeSceneResourceAndHudTemplate(this.invalidateTiles);
    state.session.initializeEntityHeightLanes();
    state.renderer.renderingEnabled = true;
    state.hud.initializePlayerSessionState(this.invalidateTiles);
  }
}
