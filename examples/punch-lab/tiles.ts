import type { Clip, Sprite } from './clips.js';
import { loop, paint, type Shot } from './film.js';

/** A button with a moving picture and a name. */
export interface Tile {
  readonly button: HTMLButtonElement;
  /** Show another clip, or none. */
  readonly show: (film: Film | undefined) => void;
  /** Keep it moving, or let it move only while it is pointed at. */
  readonly select: (selected: boolean) => void;
  /** Draw it again after its size has changed or it has come into view. */
  readonly repaint: () => void;
}

/** What a tile shows. */
export interface Film {
  readonly load: () => Promise<Clip>;
  readonly shot: (sprites: readonly Sprite[], clip: Clip) => Shot;
  /** Whom to show. Everybody unless it says otherwise. */
  readonly only?: (sprite: Sprite) => boolean;
}

/** The clips are made one after another, so that the page stays quick while they are. */
let queue: Promise<unknown> = Promise.resolve();

function inTurn(load: () => Promise<Clip>): Promise<Clip> {
  const made = queue.then(load);

  queue = made.catch(() => undefined);

  return made;
}

/** Load a clip once, however many pictures show it. */
export function keeping(load: () => Promise<Clip>): () => Promise<Clip> {
  let clip: Promise<Clip> | undefined;

  return () => (clip ??= inTurn(load));
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function tile(label: string, film?: Film): Tile {
  const button = document.createElement('button');
  const canvas = document.createElement('canvas');
  const name = document.createElement('span');
  let clip: Clip | undefined;
  let current = film;
  let selected = false;
  let pointed = false;
  let stop: (() => void) | undefined;

  button.type = 'button';
  button.className = 'tile';
  canvas.setAttribute('aria-hidden', 'true');
  name.className = 'name';
  name.textContent = label;
  button.append(canvas, name);

  function frame(at: number): void {
    if (clip && current) {
      const { only, shot } = current;
      const sprites = clip.frames[at] ?? [];
      const cast = only ? sprites.filter(only) : sprites;

      paint(canvas, cast, shot(cast, clip));
    }
  }

  function update(): void {
    const moving = clip !== undefined && (pointed || (selected && !calm.matches));

    if (!moving) {
      stop?.();
      stop = undefined;
      frame(clip?.best ?? 0);
    } else if (clip && !stop) {
      stop = loop(clip, frame);
    }
  }

  function show(next: Film | undefined): void {
    stop?.();
    stop = undefined;
    current = next;
    clip = undefined;
    paint(canvas, [], { left: 0, width: 1, height: 1 });
    void next?.load().then((loaded) => {
      // Another choice can be made while the clip is still on its way.
      if (current === next) {
        const { only } = next;

        clip = loaded;
        // Somebody may well be there, but nobody will ever see him.
        button.classList.toggle('unseen', only ? !loaded.frames.flat().some(only) : false);
        update();
      }
    });
  }

  const point = (over: boolean) => (): void => {
    pointed = over;
    update();
  };

  button.addEventListener('pointerenter', point(true));
  button.addEventListener('pointerleave', point(false));
  button.addEventListener('focus', () => {
    // A click also focuses the button. Only the keyboard has no other way to point.
    if (button.matches(':focus-visible')) {
      point(true)();
    }
  });
  button.addEventListener('blur', point(false));
  show(film);

  return {
    button,
    show,
    select(now) {
      selected = now;
      button.setAttribute('aria-pressed', String(now));
      update();
    },
    repaint: update,
  };
}
