import type { BadstrGame } from '../game/controller.js';
import { ResourceId, SoundSequence } from '../game/game-rules.js';
import { waitNominalSecondsOrKey } from '../game/clock.js';

/** Frozen pre-removal startup: reference-only ordering and resource selection. */
export async function runResourceStartup(this: BadstrGame): Promise<void> {
    const state = this.components;

    state.renderer.hardwareProfile = 254;
    state.input.activeLowControls = 31;
    await this.loadResource(ResourceId.Splash);
    this.buffers.video.set(state.resources.splash);
    this.environment.present(this.buffers.video, 6);
    await waitNominalSecondsOrKey(this.environment.clock, 3, () => this.pollKey());
    this.soundTicks = this.environment.clock.readTick();
    this.soundTimerActive = true;

    if (this.buffers.kind === 'ega') {
      state.ega.initializeEgaVideoWorkBuffers(this.buffers);
    } else {
      state.cga.initializeCgaVideoWorkBuffers();
    }

    await this.loadResource(ResourceId.IntroTiles);
    state.scenes.prepareTitleTilePlanes();
    state.renderer.renderAndFlushEnabledRectangle(this.buffers);
    this.environment.present(this.buffers.video, state.renderer.videoMode);
    await waitNominalSecondsOrKey(this.environment.clock, 3, () => this.pollKey());
    await this.loadResource(ResourceId.TilePatterns);
    state.audio.soundSequence = SoundSequence.Music;
    await this.runSessionLoop();
  }

export async function loadResource(this: BadstrGame, index: ResourceId): Promise<void> {
    await this.components.resources.loadResourceByIndex(this.assets, index, {
      show: (message) => this.environment.showMessage(message),
      waitForKey: () => this.waitForResourceErrorKey(),
    });
  }

export async function waitForResourceErrorKey(this: BadstrGame): Promise<void> {
    while (this.pollKey() === 0) {
      await this.environment.yieldInput();
    }
  }

