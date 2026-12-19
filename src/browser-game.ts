import type { AudioSink } from './audio/index.js';
import { browserAudioSink } from './audio/browser-audio-sink.js';
import { game } from './game/game.js';
import type { Game, GameArtwork, GameOptions, TimingProvider } from './game/index.js';
import { validateGame } from './game/validation.js';
import { DisplayAspectRatio } from './geometry.js';
import { AUDIO_INTERVAL_MS } from './audio/time.js';
import { browserRenderer } from './rendering/browser-renderer.js';
import { canvasFont } from './rendering/canvas-font.js';
import type { Font, Renderer } from './rendering/index.js';
import { requiredElement, validateNumber, validateObject } from './utils.js';
import shippedArtwork from './compiled-artwork.js';
import fontUrl from './compiled-font.js';

/** The browser page supplies timing, drawing and sound for each run. */
export interface BrowserGame extends TimingProvider {
  readonly renderer: Renderer;
  readonly speaker: AudioSink;
  /** Load the screen font and enable Play. */
  initialize(artwork?: GameArtwork): Promise<void>;
  /** Run until the player quits or the page closes. */
  start(): Promise<void>;
  /** Stop the game and release the page's listeners, font and audio. */
  dispose(): Promise<void>;
}

/** Use the page's controls by default. Custom pages can supply their own streets and enemies. */
export function browserGame(
  options: Pick<GameOptions, 'streets' | 'nextStreetIndex' | 'families'> & {
    elements?: { canvas: HTMLCanvasElement; start: HTMLButtonElement; status: HTMLElement };
    /** Observe each new game just before the opening picture. */
    onStart?: (game: Game) => void;
  } = {},
): BrowserGame {
  validateObject(options, 'options');

  const {
    streets,
    nextStreetIndex,
    families,
    onStart,
    elements = {
      canvas: requiredElement('#game', HTMLCanvasElement),
      start: requiredElement('#start', HTMLButtonElement),
      status: requiredElement('#status', HTMLElement),
    },
  } = options;

  validateGame({ streets, nextStreetIndex, families });
  validateObject(elements, 'elements');

  if (onStart !== undefined && typeof onStart !== 'function') {
    throw new TypeError('onStart must be a function');
  }

  const { canvas, start: button, status } = elements;

  validateObject(canvas, 'canvas');
  validateObject(button, 'button');
  validateObject(status, 'status');

  if (typeof canvas.addEventListener !== 'function' || typeof canvas.focus !== 'function') {
    throw new TypeError('canvas must support events and focus');
  }

  if (typeof button.addEventListener !== 'function') {
    throw new TypeError('start must support events');
  }

  const listeners = new AbortController();
  const { signal } = listeners;
  const renderer = browserRenderer(canvas, DisplayAspectRatio, signal);
  const speaker = browserAudioSink();
  let phase: 'loading' | 'ready' | 'running' | 'disposed' = 'loading';
  let display: { artwork: GameArtwork; font: Font } | undefined;
  let active: Game | undefined;
  let timer: ReturnType<typeof setInterval> | undefined;
  let startedAt = 0;

  async function stopSession(): Promise<void> {
    active?.keyboard.releaseAll();
    active?.stop();
    active = undefined;

    if (timer !== undefined) {
      clearInterval(timer);
      timer = undefined;
    }

    await speaker.close();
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
      button.disabled = false;
      status.textContent = '';
    },
    async start() {
      if (phase !== 'ready' || !display) {
        return;
      }

      phase = 'running';
      button.disabled = true;
      let message = 'Game ended';

      try {
        await speaker.activate();

        if (signal.aborted) {
          return;
        }

        startedAt = performance.now();
        const current = game({
          ...display,
          clock: page,
          speaker,
          renderer,
          streets,
          nextStreetIndex,
          families,
        });

        active = current;
        timer = setInterval(() => current.serviceSoundTimer(), AUDIO_INTERVAL_MS);
        canvas.focus();
        button.hidden = true;
        status.textContent = '';
        onStart?.(current);
        await current.run();
      } catch (error) {
        if (!signal.aborted) {
          console.error(error);
          message = 'The game stopped unexpectedly';
        }
      } finally {
        await stopSession();

        if (!signal.aborted) {
          phase = 'ready';
          status.textContent = message;
          button.hidden = false;
          button.disabled = false;
          button.textContent = 'Restart';
        }
      }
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

  function point(event: MouseEvent, activate: boolean): boolean {
    if (!active) {
      return false;
    }

    const bounds = canvas.getBoundingClientRect();

    return (
      bounds.width > 0 &&
      bounds.height > 0 &&
      active.lobby.point(
        ((event.clientX - bounds.left) * 100) / bounds.width,
        ((event.clientY - bounds.top) * 100) / bounds.height,
        activate,
      )
    );
  }

  canvas.addEventListener(
    'pointermove',
    (event) => {
      canvas.style.cursor = point(event, false) ? 'pointer' : '';
    },
    { signal },
  );
  canvas.addEventListener(
    'click',
    (event) => {
      canvas.focus();
      point(event, true);
      canvas.style.cursor = '';
    },
    { signal },
  );

  canvas.addEventListener(
    'keydown',
    (event) => {
      if (!active) {
        return;
      }

      const { code, key, ctrlKey, metaKey } = event;

      if (ctrlKey && code === 'KeyX') {
        event.preventDefault();
        active.stop();

        return;
      }

      // Walking and attacking use held buttons. Auto-repeat must not move or confirm a
      // menu selection when a player opens the menu mid-action.
      if (
        event.repeat &&
        !ctrlKey &&
        !metaKey &&
        (code === 'Escape' || code === 'Enter' || code === 'Numpad5' || code.startsWith('Arrow'))
      ) {
        event.preventDefault();

        return;
      }

      // Leave browser shortcuts alone.
      if (!ctrlKey && !metaKey && active.keyboard.press(code, key)) {
        event.preventDefault();
      }
    },
    { signal },
  );
  canvas.addEventListener(
    'keyup',
    (event) => {
      if (active?.keyboard.release(event.code)) {
        event.preventDefault();
      }
    },
    { signal },
  );
  window.addEventListener('blur', () => active?.keyboard.releaseAll(), { signal });
  window.addEventListener(
    'pagehide',
    () => {
      void page.dispose().catch((error: unknown) => console.error(error));
    },
    { signal },
  );

  return page;
}
