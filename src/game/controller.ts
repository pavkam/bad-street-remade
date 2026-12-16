import type { ActorServices } from './actors/actor.js';
import { type ActorFamily, FAMILIES } from './actors/families.js';
import { Ink } from './rendering/palette.js';
import { checkDrawable } from './actors/family-checks.js';
import { AttractDemo } from './flow/attract-demo.js';
import { StagePlay } from './flow/stage-play.js';
import { TitleMenu } from './flow/title-menu.js';
import { type RandomInteger, randomInteger } from './random.js';
import { hudPictureKey } from './rendering/scene/hud-paint.js';
import { type GameArtwork, type IndexedBitmap, spritesWithPictures } from '../resources.js';
import { UPDATES_PER_FRAME } from './units.js';
import { GameBoundary } from './boundary.js';
import { ButtonSet } from './input/control-button.js';
import { LEAVE_KEY } from './input/controls.js';

import type { Street } from './streets/street.js';
import type { FlowStep } from './session/players.js';
import { GameComponents } from './components.js';
import type { GameKeyboard } from './input/keyboard.js';
import { createVideoBuffers, type VideoBuffers } from './rendering/video-buffers.js';
import type { Presentation } from './rendering/screen.js';
import type { SceneFrameEnvironment } from './rendering/scene/frame.js';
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
  readonly streets?: readonly Street[];
  /** The families of actors to play; the original's when absent. */
  readonly families?: readonly ActorFamily[] | undefined;
  randomInteger?: RandomInteger;
  clock: GameClock;
  speaker: GameSpeaker;
  /** Show a picture. */
  present(video: Uint8Array, presentation: Presentation): void;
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
  /** What each actor is given with its update: the controls it reads, leaving its room, redrawing the lives (see ActorServices). */
  readonly actorServices: ActorServices;
  private readonly frameEnvironment: SceneFrameEnvironment;
  readonly highScores: HighScoreServices;
  private readonly menu = new TitleMenu(this);
  private readonly stagePlay = new StagePlay(this);
  readonly attract = new AttractDemo(this);
  private soundTicks = 0;
  private soundTimerActive = false;
  private stopped = false;
  /** Every pose's picture (the shipped ones and those the game's families bring) and the panel's bar pieces. */
  private readonly sprites: ReadonlyMap<string, IndexedBitmap>;
  constructor(
    readonly assets: GameArtwork,
    readonly environment: GameEnvironment,
  ) {
    this.buffers = createVideoBuffers();
    this.components = new GameComponents(environment.randomInteger ?? randomInteger, {
      streets: environment.streets,
      families: environment.families,
      panoramas: assets.panoramas,
    });
    checkDrawable(environment.families ?? FAMILIES);
    this.sprites = new Map([
      ...spritesWithPictures(assets.sprites, environment.families ?? FAMILIES),
      ...[...assets.hud].map(([name, picture]): [string, IndexedBitmap] => [
        hudPictureKey(name),
        picture,
      ]),
    ]);
    this.keyboard = this.components.keyboard;
    this.actorServices = this.components.actionFrames.createEntityActionServices({
      controls: this.keyboard,
      redrawLives: () => this.components.hud.showActivePlayerLives(),
    });
    this.frameEnvironment = {
      present: () => environment.present(this.buffers.video, 'picture'),
    };
    this.highScores = {
      renderFrame: () => this.renderFrame(),
      loadScene: (color) => this.components.beginScreen(color),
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
    this.boundary(GameBoundary.FrameBefore);
    this.components.scene.renderEntityScene(this.sprites, this.buffers);

    // A requested shake runs once, with its noise burst (or, with the sound off, one tick).
    if (this.components.renderer.response.takeShake()) {
      this.components.scene.beginShake(this.buffers, this.frameEnvironment);

      if (this.components.audio.soundEnabled) {
        const duration = this.components.audio.playNoiseBurst(this.environment.speaker);

        await this.environment.waitMilliseconds(duration);
      } else {
        await waitTimerTickChanges(this.environment.clock, 1);
      }

      this.components.scene.endShake(this.buffers);
    }

    // The frame is paced, then the updates it stood for pass on the stage clock.
    await this.components.timing.paceGameFrame(this.environment.clock);
    this.components.session.clock.advance(UPDATES_PER_FRAME);
    this.serviceSoundTimer();
    this.environment.present(this.buffers.video, 'picture');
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
    this.environment.present(this.assets.splash, 'splash');
    await waitNominalSecondsOrKey(
      this.environment.clock,
      GameParameters.startup.splashSeconds,
      () => this.pollKey(),
    );
    this.soundTicks = this.environment.clock.readTick();
    this.soundTimerActive = true;

    this.buffers.backdrop.fill(0);
    this.buffers.video.fill(0);
    // The first menu redraw can uncover the title, so the backdrop holds it as well.
    this.buffers.video.set(this.assets.title.pixels);
    this.buffers.backdrop.set(this.assets.title.pixels);
    state.audio.playMusic();
    this.environment.present(this.buffers.video, 'picture');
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
      state.beginScreen(Ink.blue);
      state.renderer.response.holdStreetEdge();
      state.hud.resetClockFlash();
      state.audio.playMusic();
      const choice = await this.menu.run();

      if (choice.kind === 'attract') {
        this.attract.begin();
      }

      state.match.startGame(choice);
      await this.stagePlay.playStages();
    }
  }

  private prepareSessionScreen(): void {
    const state = this.components;

    state.renderer.response.holdStreetEdge();
    state.session.offerOpeningStreets();
    state.session.playGame(1);
    state.beginScreen(Ink.blue);
    state.renderer.hudShown.reset();
    state.match.startGame(state.session.mode);
  }
}
