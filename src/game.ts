import { BUNDLED_ARTWORK, type GameArtwork } from './resources.js';
import type { ActorFamily } from './game/actors/families.js';
import type { StreetRegistry } from './game/streets/registry.js';
import { BadstrGame, type GameEnvironment, GameExit } from './game/controller.js';
import { type GameClock, MILLISECONDS_PER_SECOND } from './game/clock.js';
import { NOMINAL_TICKS_PER_SECOND } from './game/units.js';
import { WebAudioSpeaker } from './game/audio/web-audio-speaker.js';
import { CanvasPresenter } from './canvas-presenter.js';
import type { Presentation } from './game/rendering/video-format.js';
import { type GameKey, isGameKey } from './game/input/key-codes.js';

const TICK_MILLISECONDS = MILLISECONDS_PER_SECOND / NOMINAL_TICKS_PER_SECOND;
const HELP_TEXT = 'Arrow keys to move · Enter to attack · F1 sound · F2 music';

type BrowserPhase = 'loading' | 'ready' | 'running' | 'disposed';

interface BrowserGameElements {
  canvas: HTMLCanvasElement;
  start: HTMLButtonElement;
  status: HTMLElement;
}

/** Owns the page, input, canvas, timers and audio for one browser game. */
export class BrowserGame implements GameEnvironment, GameClock {
  readonly clock = this;
  readonly speaker = new WebAudioSpeaker();
  /** The streets and families to play; a page of its own sets them in a subclass, the original's when absent. */
  readonly streets?: StreetRegistry;
  readonly families?: readonly ActorFamily[] | undefined;
  private readonly listeners = new AbortController();
  private readonly heldKeys = new Set<GameKey>();
  private readonly canvas: CanvasPresenter;
  private phase: BrowserPhase = 'loading';
  private artwork: GameArtwork | undefined;
  private game: BadstrGame | undefined;
  private startedAt = 0;
  private timer: ReturnType<typeof setInterval> | undefined;
  constructor(readonly elements: BrowserGameElements) {
    this.canvas = new CanvasPresenter(elements.canvas, this.listeners.signal);
    const options = { signal: this.listeners.signal };

    elements.start.addEventListener('click', this.onStart, options);
    elements.canvas.addEventListener('keydown', this.keyDown, options);
    elements.canvas.addEventListener('keyup', this.keyUp, options);
    window.addEventListener('blur', this.releaseKeys, options);
    window.addEventListener('pagehide', this.onPageHide, options);
  }

  static fromDocument<Game extends BrowserGame = BrowserGame>(
    this: new (elements: BrowserGameElements) => Game,
  ): Game {
    return new this({
      canvas: requiredElement('#game', HTMLCanvasElement),
      start: requiredElement('#start', HTMLButtonElement),
      status: requiredElement('#status', HTMLElement),
    });
  }

  initialize(artwork: GameArtwork = BUNDLED_ARTWORK): void {
    if (this.phase !== 'loading') {
      return;
    }

    this.artwork = artwork;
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
    if (this.phase !== 'ready' || !this.artwork) {
      return;
    }

    this.phase = 'running';
    this.elements.start.disabled = true;

    try {
      await this.speaker.activate();

      if (this.listeners.signal.aborted) {
        return;
      }

      this.startedAt = performance.now();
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
        this.elements.start.textContent = 'Restart';
      }
    }
  }

  private showMessage(message: string): void {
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

  present(video: Uint8Array, presentation: Presentation): void {
    this.canvas.present(video, presentation);
  }

  private readonly keyDown = (event: KeyboardEvent): void => {
    const { code } = event;

    if (!this.game || !isGameKey(code)) {
      return;
    }

    event.preventDefault();
    const character = typedCharacter({
      code,
      key: event.key,
      ctrlKey: event.ctrlKey,
      altKey: event.altKey,
    });

    this.heldKeys.add(code);
    this.game.keyboard.press(code, character);
  };

  private readonly keyUp = (event: KeyboardEvent): void => {
    const { code } = event;

    if (!this.game || !isGameKey(code) || !this.heldKeys.delete(code)) {
      return;
    }

    event.preventDefault();
    this.game.keyboard.release(code);
  };

  private readonly releaseKeys = (): void => {
    for (const key of this.heldKeys) {
      this.game?.keyboard.release(key);
    }

    this.heldKeys.clear();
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

/** Control-letter codes count from 1, so `Ctrl+A` types the character with code 1. */
const CONTROL_LETTER_BASE = 'A'.charCodeAt(0) - 1;

interface KeyPress {
  readonly code: GameKey;
  readonly key: string;
  readonly ctrlKey: boolean;
  readonly altKey: boolean;
}

/** The character a key press types into the game, if any: letters with Ctrl, text, Enter and Backspace. */
function typedCharacter({ code, key, ctrlKey, altKey }: KeyPress): string | undefined {
  const letter = /^Key(?<letter>[A-Z])$/.exec(code)?.groups?.letter;

  if (ctrlKey && letter) {
    return String.fromCharCode(letter.charCodeAt(0) - CONTROL_LETTER_BASE);
  }

  if (altKey) {
    return undefined;
  }

  if (key.length === 1) {
    return key;
  }

  if (code === 'Enter') {
    return '\r';
  }

  return code === 'Backspace' ? '\b' : undefined;
}

function requiredElement<T extends Element>(selector: string, elementType: new () => T): T {
  const element = document.querySelector(selector);

  if (!(element instanceof elementType)) {
    throw new Error(`Missing game element: ${selector}`);
  }

  return element;
}
