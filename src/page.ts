// The page that hosts the game: its canvas, its keys, its clock and timers, and its sound. The page
// (index.html) builds one and starts it; it builds a Game and feeds it keys and ticks.
import type { ActorFamily } from './actors/families.js';
import { BrowserOutput } from './audio/browser-output.js';
import { Game, type GameEnvironment, GameExit } from './game.js';
import { NAMED_KEYS } from './keyboard.js';
import { GameParameters } from './parameters.js';
import { BUNDLED_ARTWORK, type GameArtwork } from './rendering/artwork.js';
import type { Bitmap } from './rendering/drawing.js';
import { CanvasPresenter } from './rendering/presenter.js';
import type { Street } from './streets/street.js';
import type { GameClock } from './utils.js';

const TICK_MILLISECONDS = 1000 / GameParameters.clock.framesPerSecond;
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
  readonly speaker = new BrowserOutput();
  /** The streets and families to play; a page of its own sets them in a subclass, the original's when absent. */
  readonly streets?: readonly Street[];
  readonly families?: readonly ActorFamily[] | undefined;
  private readonly listeners = new AbortController();
  private readonly heldKeys = new Set<string>();
  private readonly canvas: CanvasPresenter;
  private phase: BrowserPhase = 'loading';
  private artwork: GameArtwork | undefined;
  private game: Game | undefined;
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

  static fromDocument<Page extends BrowserGame = BrowserGame>(
    this: new (elements: BrowserGameElements) => Page,
  ): Page {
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
      const game = new Game({ artwork: this.artwork }, this);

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

  present(picture: Bitmap): void {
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
    if (ctrlKey || metaKey || !isGameKey(code, key)) {
      return;
    }

    event.preventDefault();
    this.heldKeys.add(code);
    this.game.keyboard.press(code, typedCharacter(key));
  };

  private readonly keyUp = (event: KeyboardEvent): void => {
    const { code } = event;

    if (!this.game || !this.heldKeys.delete(code)) {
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

/** Whether the game takes a key: one of its named keys, or one that types a character (not on the number pad). */
function isGameKey(code: string, key: string): boolean {
  return NAMED_KEYS.has(code) || (key.length === 1 && !code.startsWith('Numpad'));
}

/** The character a key types into the game, if any: text, Enter and Backspace. */
function typedCharacter(key: string): string | undefined {
  if (key.length === 1) {
    return key;
  }

  return { Enter: '\r', Backspace: '\b' }[key];
}

function requiredElement<T extends Element>(selector: string, elementType: new () => T): T {
  const element = document.querySelector(selector);

  if (!(element instanceof elementType)) {
    throw new Error(`Missing game element: ${selector}`);
  }

  return element;
}
