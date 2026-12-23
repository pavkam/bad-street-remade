import type { AudioSink } from './audio/index.js';
import { AUDIO_POLL_MS } from './audio/time.js';
import { browserAudioSink } from './audio/browser-audio-sink.js';
import { game } from './game/game.js';
import { LONG_STREETS } from './streets/long-streets.js';
import { cosmeticRandom } from './playfield/chatter.js';
import type { Game, GameArtwork, GameOptions, TimingProvider } from './game/index.js';
import { validateGame } from './game/validation.js';
import { DisplayAspectRatio } from './geometry.js';
import { browserRenderer } from './rendering/browser-renderer.js';
import { canvasFont } from './rendering/canvas-font.js';
import type { Font, Renderer } from './rendering/index.js';
import {
  requiredElement,
  validateBoolean,
  validateInteger,
  validateNumber,
  validateObject,
} from './utils.js';
import shippedArtwork from './compiled-artwork.js';
import fontUrl from './compiled-font.js';
import recordings from './compiled-sounds.js';

/** The browser page supplies timing, drawing and sound for each run. */
export interface BrowserGame extends TimingProvider {
  readonly renderer: Renderer;
  readonly speaker: AudioSink;
  /** Load the screen font, and enable Play on a page that has a button. */
  initialize(artwork?: GameArtwork): Promise<void>;
  /**
   * With a button, run one game until the player quits. Without one, show the menu at once
   * and open a new game whenever one ends, until the page closes.
   */
  start(): Promise<void>;
  /**
   * God mode, for testing: endless lives, and every street on the menu. It holds for this page's games
   * until it is switched off. A stage number (from 1) becomes the menu's choice.
   */
  setGodMode(on: boolean, stage?: number): void;
  readonly godMode: boolean;
  /** Whether a person's game is under way: not the menu, and not the demo. */
  readonly inPlay: boolean;
  /** Let go of every control and pause a stage in play. The player resumes it from the pause menu. */
  pause(): void;
  /** Stop the game and release the page's listeners, font and audio. */
  dispose(): Promise<void>;
}

/** Use the page's controls by default. Custom pages can supply their own streets and enemies. */
export function browserGame(
  options: Pick<GameOptions, 'streets' | 'nextStreetIndex' | 'families'> & {
    elements?: {
      canvas: HTMLCanvasElement;
      /** Without a button the game starts at once and sound waits for the first gesture. */
      start?: HTMLButtonElement;
      status: HTMLElement;
    };
    /** Observe each new game just before the opening picture. */
    onStart?: (game: Game) => void;
    /** A custom page can run a single session. By default run the full game and lobby. */
    play?: (game: Game) => Promise<void>;
  } = {},
): BrowserGame {
  validateObject(options, 'options');

  const {
    streets,
    nextStreetIndex,
    families,
    onStart,
    play,
    elements = {
      canvas: requiredElement('#game', HTMLCanvasElement),
      start: document.querySelector<HTMLButtonElement>('button#start') ?? undefined,
      status: requiredElement('#status', HTMLElement),
    },
  } = options;

  validateGame({ streets, nextStreetIndex, families });
  validateObject(elements, 'elements');

  if (onStart !== undefined && typeof onStart !== 'function') {
    throw new TypeError('onStart must be a function');
  }

  if (play !== undefined && typeof play !== 'function') {
    throw new TypeError('play must be a function');
  }

  const { canvas, start: button, status } = elements;

  validateObject(canvas, 'canvas');

  if (button !== undefined) {
    validateObject(button, 'button');
  }

  validateObject(status, 'status');

  if (typeof canvas.addEventListener !== 'function' || typeof canvas.focus !== 'function') {
    throw new TypeError('canvas must support events and focus');
  }

  if (button !== undefined && typeof button.addEventListener !== 'function') {
    throw new TypeError('start must support events');
  }

  const listeners = new AbortController();
  const { signal } = listeners;
  const renderer = browserRenderer(canvas, DisplayAspectRatio, signal);
  const speaker = browserAudioSink(recordings);
  // Started from the date, not from Math.random, so small talk never shifts the game's own draws.
  const smallTalk = cosmeticRandom(Date.now());
  let phase: 'loading' | 'ready' | 'running' | 'disposed' = 'loading';
  let display: { artwork: GameArtwork; font: Font } | undefined;
  let active: Game | undefined;
  let timer: ReturnType<typeof setInterval> | undefined;
  let startedAt = 0;
  // Quitting opens a new game, so what a tester has switched on is kept here.
  let godMode = false;
  let menuStage: number | undefined;

  function endSession(): void {
    active?.keyboard.releaseAll();
    active?.stop();
    active = undefined;

    if (timer !== undefined) {
      clearInterval(timer);
      timer = undefined;
    }
  }

  async function stopSession(): Promise<void> {
    endSession();
    await speaker.close();
  }

  async function runSession(screen: { artwork: GameArtwork; font: Font }): Promise<void> {
    startedAt = performance.now();
    const current = game({
      ...screen,
      clock: page,
      speaker,
      renderer,
      // The page plays the long streets unless it brings its own.
      streets: streets ?? LONG_STREETS,
      nextStreetIndex,
      families,
      chatterInteger: smallTalk,
    });

    if (godMode) {
      current.setGodMode(true, menuStage);
    }

    active = current;
    timer = setInterval(() => current.serviceSoundTimer(), AUDIO_POLL_MS);
    canvas.focus();

    if (button) {
      button.hidden = true;
    }

    status.textContent = '';
    onStart?.(current);
    await (play ? play(current) : current.run());
  }

  const page: BrowserGame = {
    renderer,
    speaker,
    async initialize(artwork = shippedArtwork) {
      if (phase !== 'loading') {
        return;
      }

      validateGame({ artwork });

      try {
        const face = await new FontFace('Press Start 2P', `url(${fontUrl})`).load();

        if (signal.aborted || display) {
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
        display = { artwork, font: canvasFont(context) };
      } catch (error) {
        if (!signal.aborted) {
          console.error(error);
          status.textContent = 'The screen font could not load';
        }

        return;
      }

      phase = 'ready';

      if (button) {
        button.disabled = false;
      }

      status.textContent = '';
    },
    async start() {
      if (phase !== 'ready' || !display) {
        return;
      }

      phase = 'running';
      let message = 'Game ended';

      if (button) {
        button.disabled = true;
      }

      try {
        // The button press is the gesture that lets the sound start.
        if (button) {
          await speaker.activate();
        }

        while (!signal.aborted) {
          await runSession(display);

          if (button) {
            break;
          }

          // Back to the menu. Let the browser breathe between games.
          endSession();
          await page.waitMilliseconds(0);
        }
      } catch (error) {
        if (!signal.aborted) {
          console.error(error);
          message = button
            ? 'The game stopped unexpectedly'
            : 'The game stopped unexpectedly. Reload to play again.';
        }
      } finally {
        if (button) {
          await stopSession();
        } else {
          endSession();
          speaker.silence();
        }

        if (!signal.aborted) {
          phase = 'ready';
          status.textContent = message;

          if (button) {
            button.hidden = false;
            button.disabled = false;
            button.textContent = 'Restart';
          }
        }
      }
    },
    setGodMode(on, stage) {
      validateBoolean(on, 'on');

      if (stage !== undefined) {
        validateInteger(stage, 'stage', 1);
      }

      active?.setGodMode(on, stage);
      godMode = on;
      menuStage = stage;
    },
    get godMode() {
      return godMode;
    },
    get inPlay() {
      return active?.inPlay ?? false;
    },
    pause() {
      releaseControls();
      active?.pauseSoon();
    },
    async dispose() {
      phase = 'disposed';
      listeners.abort();
      await stopSession();
    },
    readMilliseconds() {
      return performance.now() - startedAt;
    },
    async waitUntil(deadline, refresh) {
      validateNumber(deadline, 'deadline');

      if (deadline < 0) {
        throw new RangeError('deadline must be non-negative');
      }

      if (refresh !== undefined && typeof refresh !== 'function') {
        throw new TypeError('refresh must be a function');
      }

      let request: number | undefined;
      let failure: { error: unknown } | undefined;

      function paint(): void {
        const time = page.readMilliseconds();

        if (!refresh || signal.aborted || time >= deadline) {
          return;
        }

        try {
          refresh(time);
          request = requestAnimationFrame(paint);
        } catch (error) {
          failure = { error };
        }
      }

      let now = page.readMilliseconds();

      if (refresh && now < deadline) {
        request = requestAnimationFrame(paint);
      }

      try {
        // On a computer that cannot keep up every turn is late. The page still has to paint and take keys.
        if (now >= deadline) {
          await page.waitMilliseconds(0);
          now = page.readMilliseconds();
        }

        // A hidden tab may get no refreshes. The timer still owns the deadline.
        while (now < deadline) {
          await page.waitMilliseconds(Math.max(1, deadline - now));
          now = page.readMilliseconds();
        }

        if (failure) {
          throw failure.error;
        }

        return now;
      } finally {
        if (request !== undefined) {
          cancelAnimationFrame(request);
        }
      }
    },
    waitMilliseconds(milliseconds) {
      validateNumber(milliseconds, 'milliseconds');

      return new Promise((resolve) => {
        setTimeout(resolve, Math.max(0, milliseconds));
      });
    },
  };

  function releaseControls(): void {
    active?.keyboard.releaseAll();
  }

  if (button) {
    button.addEventListener(
      'click',
      () => {
        void page.start().catch((error: unknown) => {
          console.error(error);
          status.textContent = 'The game could not start';
        });
      },
      { signal },
    );
  } else {
    // Browsers keep sound locked until the player does something. Every key or tap tries again,
    // since not all of them count (Escape, or the start of a touch). The input still reaches the game.
    const unlock = (): void => {
      void speaker.activate();
    };

    for (const type of ['keydown', 'pointerdown', 'pointerup'] as const) {
      window.addEventListener(type, unlock, { capture: true, signal });
    }
  }

  /** Where the pointer is, in percentages of the canvas. */
  function place(event: MouseEvent): { x: number; y: number } | undefined {
    const bounds = canvas.getBoundingClientRect();

    if (bounds.width <= 0 || bounds.height <= 0) {
      return undefined;
    }

    return {
      x: ((event.clientX - bounds.left) * 100) / bounds.width,
      y: ((event.clientY - bounds.top) * 100) / bounds.height,
    };
  }

  function point(event: MouseEvent, activate: boolean): boolean {
    const at = place(event);

    return active !== undefined && at !== undefined && active.lobby.point(at.x, at.y, activate);
  }

  /** The address the picture under the pointer leads to, if it leads anywhere. */
  function link(event: MouseEvent): string | undefined {
    const at = place(event);

    return active && at ? active.lobby.linkAt(at.x, at.y) : undefined;
  }

  canvas.addEventListener(
    'pointermove',
    (event) => {
      canvas.style.cursor = link(event) !== undefined || point(event, false) ? 'pointer' : '';
    },
    { signal },
  );
  canvas.addEventListener(
    'click',
    (event) => {
      canvas.focus();
      const address = link(event);

      // A browser opens a new tab only while it handles the click itself, so this cannot wait for the menu's turn.
      if (address !== undefined) {
        window.open(address, '_blank', 'noopener');

        return;
      }

      point(event, true);
      canvas.style.cursor = '';
    },
    { signal },
  );

  function press(event: KeyboardEvent): void {
    if (!active) {
      return;
    }

    const { key, ctrlKey, metaKey } = event;
    const code = controlCode(event);
    const control = code === 'ControlLeft' || code === 'ControlRight';
    // Control is an attack button, so it goes with the arrows. Any other key with it is a shortcut.
    const shortcut = metaKey || (ctrlKey && !control && !code.startsWith('Arrow'));

    // Browser shortcuts can consume the release of a key that was down already.
    if (shortcut) {
      releaseControls();

      if (ctrlKey && code === 'KeyX') {
        event.preventDefault();
        active.stop();
      }

      return;
    }

    // Held buttons drive the game until release. A repeat after focus returns must not restart
    // movement or confirm another menu choice, type a second letter or flip the sound back.
    if (event.repeat && active.keyboard.takes(code, key)) {
      event.preventDefault();

      return;
    }

    if (active.keyboard.press(code, key)) {
      if (event.target !== canvas) {
        canvas.focus();
      }

      // The browser still needs Control itself for its own shortcuts.
      if (!control) {
        event.preventDefault();
      }
    }
  }

  canvas.addEventListener('keydown', press, { signal });
  // Clicking the margin or returning to the tab can leave focus on the page.
  // Never capture input from another control, such as the Punch Lab selector.
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.target === document.body && !event.defaultPrevented) {
        press(event);
      }
    },
    { signal },
  );

  // A release can be delivered to a different target.
  window.addEventListener(
    'keyup',
    (event) => {
      if (active?.keyboard.release(controlCode(event))) {
        event.preventDefault();
      }
    },
    { capture: true, signal },
  );
  canvas.addEventListener('blur', releaseControls, { signal });
  window.addEventListener('blur', () => page.pause(), { signal });
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) {
        page.pause();
      } else {
        releaseControls();
      }
    },
    { signal },
  );
  // A click in the ring gives the player a way to clear a completely lost release.
  canvas.addEventListener('pointerdown', releaseControls, { signal });
  window.addEventListener(
    'pagehide',
    () => {
      void page.dispose().catch((error: unknown) => console.error(error));
    },
    { signal },
  );

  return page;
}

// Some keyboard bridges report only the named key, especially on release.
function controlCode(event: KeyboardEvent): string {
  return event.code && event.code !== 'Unidentified' ? event.code : event.key;
}
