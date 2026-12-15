import type { ActorFamily } from './actors/families.js';
import { AttractDemo } from './flow/attract-demo.js';
import { StagePlay } from './flow/stage-play.js';
import { TitleMenu } from './flow/title-menu.js';
import { placeTitlePicture } from './rendering/opening-picture.js';
import { type RandomInteger, randomInteger } from './random.js';
import { type GameArtwork, type IndexedBitmap, spriteImagesInPoseOrder } from '../resources.js';

import { SoundSequence } from './audio/sound-cues.js';
import { spritePoses } from './actors/sheets.js';
import type { StreetRegistry } from './streets/registry.js';
import { resetSessionWorkspace } from './session/reset.js';
import { GameComponents } from './components.js';
import type { GameKeyboard } from './input/keyboard.js';
import { createVideoBuffers, type VideoBuffers } from './rendering/video-buffers.js';
import type { DisplayProfile, Presentation } from './rendering/video-format.js';
import type { SceneFrameEnvironment } from './rendering/scene/frame.js';
import { RESPONSE_IDLE } from './rendering/scene/view.js';
import { INITIAL_FURTHEST_STREET } from './session/players.js';
import type { InvalidateTiles } from './rendering/tiles.js';
import type { HighScoreServices } from './session/high-scores.js';
import type { GameSpeaker } from './audio/speaker.js';
import { GameParameters } from './parameters.js';
import { type GameClock, waitNominalSecondsOrKey } from './clock.js';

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
  onBoundary?(name: string, game: BadstrGame): void;
}
export class GameExit extends Error {
  constructor(readonly exitCode: number) {
    super('Original game exited');
  }
}
export class BadstrGame {
  readonly components: GameComponents;
  private spriteImages: readonly IndexedBitmap[] | undefined;

  /** The sprite pictures by pose number, resolved from their names the first time they are drawn. */
  get sprites(): readonly IndexedBitmap[] {
    this.spriteImages ??= spriteImagesInPoseOrder(this.assets.sprites, spritePoses);

    return this.spriteImages;
  }

  readonly buffers: VideoBuffers;
  readonly keyboard: GameKeyboard;
  readonly actions;
  readonly frameEnvironment: SceneFrameEnvironment;
  readonly highScores: HighScoreServices;
  private readonly menu = new TitleMenu(this);
  private readonly stagePlay = new StagePlay(this);
  private readonly attract = new AttractDemo(this);
  private soundTicks = 0;
  private soundTimerActive = false;
  private stopped = false;
  constructor(
    readonly assets: GameArtwork,
    readonly environment: GameEnvironment,
  ) {
    this.buffers = createVideoBuffers(environment.graphics ?? 'cga');
    this.components = new GameComponents(environment.randomInteger ?? randomInteger, {
      streets: environment.streets,
      families: environment.families,
    });
    this.keyboard = this.components.keyboard;
    this.actions = this.components.actionFrames.createEntityActionServices({
      controls: this.keyboard,
      redrawLives: () => this.components.hud.drawActivePlayerLives(this.invalidateTiles),
    });
    this.frameEnvironment = {
      clock: environment.clock,
      present: () => environment.present(this.buffers.video, this.components.renderer.profile),
      playNoise: async () => {
        const duration = this.components.speaker.playNoiseBurst(environment.speaker);

        await environment.waitMilliseconds(duration);
      },
    };
    this.highScores = {
      invalidate: this.invalidateTiles,
      renderFrame: () => this.renderFrame(),
      waitWithSceneUpdates: (delay) => this.waitWithSceneUpdates(delay),
      checkAttractExit: () => this.handleAttractDemoExit(),
      pollKey: () => this.pollKey(),
      readNameKey: () => {
        this.boundary('high-score.key');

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

  boundary(name: string): void {
    this.environment.onBoundary?.(name, this);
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
    const result = this.keyboard.pollKeysAndHotkeys(this.environment.speaker);

    if (this.stopped || result.exited) {
      throw new GameExit(result.exited ? result.exitCode : 0);
    }

    this.components.input.cachedKey = result.key;

    return result.key;
  }

  readFire(): boolean {
    return this.components.input.readFireHistory(this.keyboard).pressed;
  }

  stop(): void {
    this.stopped = true;
    this.environment.speaker.silence();
  }

  async renderFrame(): Promise<void> {
    if (this.stopped) {
      throw new GameExit(0);
    }

    this.serviceSoundTimer();
    this.boundary('frame.before');
    await this.components.scene.renderEntitySceneAndPaceFrame(
      this.sprites,
      this.buffers,
      this.frameEnvironment,
    );
    this.serviceSoundTimer();
    this.environment.present(this.buffers.video, this.components.renderer.profile);
    this.boundary('frame.after');
  }

  async waitWithSceneUpdates(delay: number): Promise<boolean> {
    this.components.timing.waitCountdown = delay;
    do {
      if (this.pollKey() === '1') {
        return true;
      }

      await this.renderFrame();
    } while (this.components.timing.waitCountdown !== 0);

    return false;
  }

  /** Present bundled opening artwork in the original order before entering the menu loop. */
  async run(): Promise<void> {
    const state = this.components;

    state.input.heldButtons = 0;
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
    state.audio.soundSequence = SoundSequence.Music;
    this.environment.present(this.buffers.video, state.renderer.profile);
    await waitNominalSecondsOrKey(this.environment.clock, GameParameters.startup.titleSeconds, () =>
      this.pollKey(),
    );
    state.renderer.glyphs = this.assets.glyphs;
    state.audio.soundSequence = SoundSequence.Music;
    await this.runSessionLoop();
  }

  async runSessionLoop(): Promise<void> {
    const state = this.components;

    this.prepareSessionScreen();

    for (;;) {
      state.renderer.rendererResponseCount = RESPONSE_IDLE;
      state.renderer.holdBoundaryResponse();
      state.hud.markTimerTileCellsDirty();
      state.audio.soundSequence = SoundSequence.Music;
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
    state.renderer.holdBoundaryResponse();
    state.session.furthestStreetId = INITIAL_FURTHEST_STREET;
    state.session.playerCount = 1;
    state.scenes.resetSceneRendererState();
    state.scenes.initializeSceneResourceAndHudTemplate(this.invalidateTiles);
    state.session.initializeEntityHeightLanes();
    state.renderer.renderingEnabled = true;
    state.hud.initializePlayerSessionState(this.invalidateTiles);
  }

  /** Whether the attract demo should end now (a key, fire, or its countdown); see `AttractDemo`. */
  handleAttractDemoExit(): Promise<boolean> {
    return this.attract.checkExit();
  }

  /** End the demo: show the high-score table and wait for a key. */
  finishAttractDemo(): Promise<boolean> {
    return this.attract.finish();
  }
}
