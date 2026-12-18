// The page that hosts the game: its canvas, its keys, its clock and timers, and its sound. The page
// (index.html) builds one and starts it; it builds a Game and feeds it keys and ticks.
import type { UnitFamily } from '../units/families.js';
import { browserAudioSink } from '../audio/browser-audio-sink.js';
import { Game } from '../game/game.js';
import type { GameEnvironment } from '../game/index.js';
import { GameExit } from '../game/game-exit.js';
import { BrowserKeyboard } from '../keyboard/browser-keyboard.js';
import { BUNDLED_ARTWORK, type GameArtwork } from '../artwork/index.js';
import { BrowserPresenter } from '../rendering/browser-presenter.js';
import fontUrl from './compiled-font.js';
import { canvasFont } from '../rendering/canvas-font.js';
import type { Font, Picture } from '../rendering/index.js';
import type { Street } from '../streets/street.js';
import { requiredElement } from '../utils.js';
import { BrowserClock, TICK_MILLISECONDS } from './browser-clock.js';

const HELP_TEXT = 'Arrow keys to move · Enter to attack · F1 sound · F2 music';

type BrowserPhase = 'loading' | 'ready' | 'running' | 'disposed';

interface BrowserGameElements {
  canvas: HTMLCanvasElement;
  start: HTMLButtonElement;
  status: HTMLElement;
}

/** Owns the page, input, canvas, timers and audio for one browser game. */
export class BrowserGame implements GameEnvironment {
  readonly clock = new BrowserClock();
  readonly speaker = browserAudioSink();
  /** The keyboard of the game being played: each game starts with one that holds no keys. */
  keyboard = new BrowserKeyboard();
  /** The streets and families to play; a page of its own sets them in a subclass, the shipped ones when absent. */
  readonly streets?: readonly Street[];
  readonly families?: readonly UnitFamily[] | undefined;
  private readonly listeners = new AbortController();
  private readonly canvas: BrowserPresenter;
  private phase: BrowserPhase = 'loading';
  private display: { artwork: GameArtwork; font: Font } | undefined;
  private game: Game | undefined;
  private timer: ReturnType<typeof setInterval> | undefined;
  constructor(readonly elements: BrowserGameElements) {
    this.canvas = new BrowserPresenter(elements.canvas, this.listeners.signal);
    const options = { signal: this.listeners.signal };

    elements.start.addEventListener('click', this.onStart, options);
    elements.canvas.addEventListener('keydown', this.keyDown, options);
    elements.canvas.addEventListener('keyup', this.keyUp, options);
    window.addEventListener('blur', this.releaseKeys, options);
    window.addEventListener('pagehide', this.onPageHide, options);
  }

  static fromDocument<Page extends BrowserGame = BrowserGame>(
    this: new (elements: BrowserGameElements) => Page,
  ): Page {
    return new this({
      canvas: requiredElement('#game', HTMLCanvasElement),
      start: requiredElement('#start', HTMLButtonElement),
      status: requiredElement('#status', HTMLElement),
    });
  }

  async initialize(artwork: GameArtwork = BUNDLED_ARTWORK): Promise<void> {
    if (this.phase !== 'loading') {
      return;
    }

    const { signal } = this.listeners;

    try {
      const face = await new FontFace('Press Start 2P', `url(${fontUrl})`).load();

      if (signal.aborted || this.display) {
        return;
      }

      const context = document
        .createElement('canvas')
        .getContext('2d', { willReadFrequently: true });

      if (!context) {
        throw new Error('Canvas text is unavailable');
      }

      const { fonts } = document;

      fonts.add(face);
      signal.addEventListener('abort', () => fonts.delete(face));
      this.display = { artwork, font: canvasFont(context) };
    } catch (error) {
      if (!signal.aborted) {
        console.error(error);
        this.showMessage('The screen font could not load');
      }

      return;
    }

    this.phase = 'ready';
    this.elements.start.disabled = false;
    this.showMessage(HELP_TEXT);
  }

  private readonly onStart = (): void => {
    void this.start().catch((error: unknown) => {
      console.error(error);
      this.showMessage('The game could not start');
    });
  };

  async start(): Promise<void> {
    if (this.phase !== 'ready' || !this.display) {
      return;
    }

    this.phase = 'running';
    this.elements.start.disabled = true;

    try {
      await this.speaker.activate();

      if (this.listeners.signal.aborted) {
        return;
      }

      this.clock.start();
      this.keyboard = new BrowserKeyboard();
      const game = new Game(this.display, this);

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
        this.elements.start.textContent = 'Restart';
      }
    }
  }

  private showMessage(message: string): void {
    this.elements.status.textContent = message;
  }

  waitMilliseconds(milliseconds: number): Promise<void> {
    return this.clock.waitMilliseconds(milliseconds);
  }

  yieldInput(): Promise<void> {
    return this.waitMilliseconds(0);
  }

  present(picture: Picture): void {
    this.canvas.present(picture);
  }

  private readonly keyDown = (event: KeyboardEvent): void => {
    if (!this.game) {
      return;
    }

    const { code, key, ctrlKey, metaKey } = event;

    if (ctrlKey && code === 'KeyX') {
      event.preventDefault();
      this.game.stop();

      return;
    }

    // With Ctrl or Cmd a key is the browser's: reload, copy, a new tab.
    if (!ctrlKey && !metaKey && this.keyboard.press(code, key)) {
      event.preventDefault();
    }
  };

  private readonly keyUp = (event: KeyboardEvent): void => {
    if (this.keyboard.release(event.code)) {
      event.preventDefault();
    }
  };

  private readonly releaseKeys = (): void => {
    this.keyboard.releaseAll();
  };

  private async stopSession(): Promise<void> {
    this.releaseKeys();
    this.game?.stop();
    this.game = undefined;

    if (this.timer !== undefined) {
      clearInterval(this.timer);
      this.timer = undefined;
    }

    await this.speaker.close();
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
