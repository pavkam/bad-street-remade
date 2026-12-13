import {
  BUNDLED_ARTWORK,
  decodeEmbeddedArtwork,
  type EmbeddedArtwork,
  type GameArtwork,
} from './resources.js';
import { BadstrGame, type GameEnvironment, GameExit } from './game/controller.js';
import type { GameClock } from './game/clock.js';
import type { GameSpeaker } from './game/audio/speaker.js';
import { fillImpactNoise } from './game/audio/impact-noise.js';
import { decodeVideoFrame } from './game/rendering/display.js';
import { VideoMode } from './game/rendering/video-format.js';
import type { GraphicsProfile } from './game/rendering/video-buffers.js';
import { KEY_RELEASE_BIT, KeyCharacter, scanForBrowserCode } from './game/input/key-codes.js';
import { MILLISECONDS_PER_SECOND, NOMINAL_TICKS_PER_SECOND } from './game/timing.js';

const TICK_MILLISECONDS = MILLISECONDS_PER_SECOND / NOMINAL_TICKS_PER_SECOND;
const AUDIO_VOLUME = 0.1;
const AUDIO_HIGH_PASS_HERTZ = 80;
const CONTROL_KEY_OFFSET = 64;
const LETTER_CODE_INDEX = 3;
const BYTE_CHARACTER_LIMIT = 255;
const HELP_TEXT = 'Arrow keys to move · Enter to attack · F1 sound · F2 music';

type BrowserPhase = 'loading' | 'ready' | 'running' | 'failed' | 'disposed';

export interface BrowserGameElements {
  canvas: HTMLCanvasElement;
  start: HTMLButtonElement;
  status: HTMLElement;
  graphics: HTMLSelectElement;
}

/** Owns the page, input, canvas, timers and audio for one browser game. */
export class BrowserGame implements GameEnvironment, GameClock, GameSpeaker {
  readonly clock = this;
  readonly speaker = this;
  graphics: GraphicsProfile = 'cga';
  private readonly listeners = new AbortController();
  private readonly heldKeys = new Map<string, number>();
  private readonly context: CanvasRenderingContext2D;
  private phase: BrowserPhase = 'loading';
  private artwork: GameArtwork | undefined;
  private game: BadstrGame | undefined;
  private startedAt = 0;
  private timer: ReturnType<typeof setInterval> | undefined;
  private frame: ImageData | undefined;
  private audio: AudioContext | undefined;
  private oscillator: OscillatorNode | undefined;
  private toneGain: GainNode | undefined;
  private outputGain: GainNode | undefined;
  private noise: AudioBufferSourceNode | undefined;
  private toneActive = false;
  constructor(readonly elements: BrowserGameElements) {
    const context = elements.canvas.getContext('2d', { alpha: false });

    if (!context) {
      throw new Error('Canvas2D unavailable');
    }

    this.context = context;
    const options = { signal: this.listeners.signal };

    elements.start.addEventListener('click', this.onStart, options);
    elements.canvas.addEventListener('keydown', this.keyDown, options);
    elements.canvas.addEventListener('keyup', this.keyUp, options);
    window.addEventListener('blur', this.releaseKeys, options);
    window.addEventListener('pagehide', this.onPageHide, options);
  }

  static fromDocument(): BrowserGame {
    return new BrowserGame({
      canvas: requiredElement('#game', HTMLCanvasElement),
      start: requiredElement('#start', HTMLButtonElement),
      status: requiredElement('#status', HTMLElement),
      graphics: requiredElement('#graphics', HTMLSelectElement),
    });
  }

  initialize(sources: EmbeddedArtwork = BUNDLED_ARTWORK): void {
    if (this.phase !== 'loading') {
      return;
    }

    try {
      this.artwork = decodeEmbeddedArtwork(sources);
      this.phase = 'ready';
      this.elements.start.disabled = false;
      this.showMessage(HELP_TEXT);
    } catch (error) {
      console.error(error);
      this.phase = 'failed';
      this.showMessage('Game artwork is unavailable');
    }
  }

  private readonly onStart = (): void => {
    void this.start().catch((error: unknown) => {
      console.error(error);
      this.showMessage('The game could not start');
    });
  };

  async start(): Promise<void> {
    if (this.phase !== 'ready' || !this.artwork) {
      return;
    }

    this.phase = 'running';
    this.elements.start.disabled = true;
    this.elements.graphics.disabled = true;

    try {
      await this.activateAudio();

      if (this.listeners.signal.aborted) {
        return;
      }

      this.startedAt = performance.now();
      this.graphics = this.elements.graphics.value === 'ega' ? 'ega' : 'cga';
      const game = new BadstrGame(this.artwork, this);

      this.game = game;
      this.timer = setInterval(() => game.serviceSoundTimer(), TICK_MILLISECONDS);
      this.elements.canvas.focus();
      this.elements.start.hidden = true;
      this.showMessage(HELP_TEXT);
      await game.run();
    } catch (error) {
      if (!this.listeners.signal.aborted) {
        if (error instanceof GameExit) {
          this.showMessage('Game ended');
        } else {
          console.error(error);
          this.showMessage('The game stopped unexpectedly');
        }
      }
    } finally {
      await this.stopSession();

      if (!this.listeners.signal.aborted) {
        this.phase = 'ready';
        this.elements.start.hidden = false;
        this.elements.start.disabled = false;
        this.elements.graphics.disabled = false;
        this.elements.start.textContent = 'Restart';
      }
    }
  }

  showMessage(message: string): void {
    this.elements.status.textContent = message;
  }

  readTick(): number {
    return Math.floor((performance.now() - this.startedAt) / TICK_MILLISECONDS);
  }

  async waitForNextTick(previous: number): Promise<number> {
    while (this.readTick() === previous) {
      const due = this.startedAt + (this.readTick() + 1) * TICK_MILLISECONDS;

      await this.waitMilliseconds(Math.max(1, due - performance.now()));
    }

    return this.readTick();
  }

  waitMilliseconds(milliseconds: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(resolve, Math.max(0, milliseconds));
    });
  }

  yieldInput(): Promise<void> {
    return this.waitMilliseconds(0);
  }

  present(video: Uint8Array, mode: number): void {
    if (mode !== VideoMode.Cga && mode !== VideoMode.Monochrome && mode !== VideoMode.Ega) {
      return;
    }

    const frame = decodeVideoFrame(video, mode, this.frame?.data);
    const { canvas } = this.elements;

    if (canvas.width !== frame.width || canvas.height !== frame.height) {
      canvas.width = frame.width;
      canvas.height = frame.height;
    }

    if (this.frame?.data !== frame.pixels) {
      this.frame = new ImageData(frame.pixels, frame.width, frame.height);
    }

    this.context.putImageData(this.frame, 0, 0);
  }

  private readonly keyDown = (event: KeyboardEvent): void => {
    const scan = scanForBrowserCode(event.code);

    if (!this.game || scan === undefined) {
      return;
    }

    event.preventDefault();
    let ascii =
      event.key.length === 1
        ? event.key.charCodeAt(0)
        : event.code === 'Enter'
          ? KeyCharacter.Enter
          : event.code === 'Backspace'
            ? KeyCharacter.Backspace
            : KeyCharacter.None;

    if (event.ctrlKey && /^Key[A-Z]$/.test(event.code)) {
      ascii = event.code.charCodeAt(LETTER_CODE_INDEX) - CONTROL_KEY_OFFSET;
    } else if (event.altKey || ascii > BYTE_CHARACTER_LIMIT) {
      ascii = KeyCharacter.None;
    }

    this.heldKeys.set(event.code, scan);
    this.game.keyboard.submit({ scan, ascii });
  };

  private readonly keyUp = (event: KeyboardEvent): void => {
    const scan = this.heldKeys.get(event.code);

    if (!this.game || scan === undefined) {
      return;
    }

    event.preventDefault();
    this.heldKeys.delete(event.code);
    this.game.keyboard.submit({ scan: scan | KEY_RELEASE_BIT, ascii: KeyCharacter.None });
  };

  private readonly releaseKeys = (): void => {
    for (const scan of this.heldKeys.values()) {
      this.game?.keyboard.submit({ scan: scan | KEY_RELEASE_BIT, ascii: KeyCharacter.None });
    }

    this.heldKeys.clear();
  };

  private async activateAudio(): Promise<void> {
    try {
      const context = new AudioContext();

      this.audio = context;
      const oscillator = context.createOscillator();
      const toneGain = context.createGain();
      const outputGain = context.createGain();
      const coupling = context.createBiquadFilter();

      this.oscillator = oscillator;
      this.toneGain = toneGain;
      this.outputGain = outputGain;
      oscillator.type = 'square';
      toneGain.gain.value = 0;
      outputGain.gain.value = AUDIO_VOLUME;
      coupling.type = 'highpass';
      coupling.frequency.value = AUDIO_HIGH_PASS_HERTZ;
      oscillator.connect(toneGain).connect(outputGain);
      outputGain.connect(coupling).connect(context.destination);
      oscillator.start();
      await context.resume();
    } catch (error) {
      console.warn('Browser audio activation unavailable', error);
      await this.closeAudio();
    }
  }

  playTone(frequencyHz: number): void {
    if (this.audio && this.oscillator && this.toneGain) {
      this.toneActive = true;
      this.oscillator.frequency.setValueAtTime(frequencyHz, this.audio.currentTime);
      this.toneGain.gain.setValueAtTime(this.noise ? 0 : 1, this.audio.currentTime);
    }
  }

  silence(): void {
    this.toneActive = false;

    if (this.audio && this.toneGain) {
      this.toneGain.gain.setValueAtTime(0, this.audio.currentTime);
    }
  }

  playNoise(durationMilliseconds: number): void {
    if (!this.audio || !this.outputGain || durationMilliseconds <= 0) {
      return;
    }

    this.noise?.stop();
    const count = Math.ceil(
      (this.audio.sampleRate * durationMilliseconds) / MILLISECONDS_PER_SECOND,
    );
    const buffer = this.audio.createBuffer(1, count, this.audio.sampleRate);

    fillImpactNoise(buffer.getChannelData(0));

    const noise = this.audio.createBufferSource();

    noise.buffer = buffer;
    noise.connect(this.outputGain);
    this.noise = noise;
    // One speaker produces the impact. A simultaneously mixed tone makes it brighter.
    this.toneGain?.gain.setValueAtTime(0, this.audio.currentTime);
    noise.onended = () => {
      if (this.noise === noise) {
        this.noise = undefined;

        if (this.audio && this.toneGain) {
          this.toneGain.gain.setValueAtTime(this.toneActive ? 1 : 0, this.audio.currentTime);
        }
      }
    };

    noise.start();
  }

  private async stopSession(): Promise<void> {
    this.releaseKeys();
    this.game?.stop();
    this.game = undefined;

    if (this.timer !== undefined) {
      clearInterval(this.timer);
      this.timer = undefined;
    }

    await this.closeAudio();
  }

  private async closeAudio(): Promise<void> {
    this.noise?.stop();
    this.noise = undefined;
    this.oscillator?.stop();
    const audio = this.audio;

    this.audio = undefined;
    this.oscillator = undefined;
    this.toneGain = undefined;
    this.outputGain = undefined;
    this.toneActive = false;

    try {
      await audio?.close();
    } catch (error) {
      // Cleanup must still restore the page when a browser has already closed audio.
      console.warn('Browser audio cleanup unavailable', error);
    }
  }

  private readonly onPageHide = (): void => {
    void this.dispose().catch((error: unknown) => console.error(error));
  };

  async dispose(): Promise<void> {
    this.phase = 'disposed';
    this.listeners.abort();
    await this.stopSession();
  }
}

function requiredElement<T extends Element>(selector: string, elementType: new () => T): T {
  const element = document.querySelector(selector);

  if (!(element instanceof elementType)) {
    throw new Error(`Missing game element: ${selector}`);
  }

  return element;
}
