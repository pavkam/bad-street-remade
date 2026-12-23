import type { Clip } from './clips.js';
import { paint, type Shot } from './film.js';
import { type SoundDesk, titleOf } from './sound-desk.js';

/** Shows a clip on a screen, with its sounds and the buttons to look at it closely. */
export interface Projector {
  /** Load a clip and start it, or clear the screen until there is one. */
  show(clip: Clip | undefined, shot: Shot): void;
  play(): void;
  pause(): void;
  /** Draw the same picture again after the size has changed. */
  repaint(): void;
  /** The line under the screen. */
  say(text: string): void;
}

const LIT_MS = 260;
const HALF = 0.5;
const SPEEDS = [
  ['Full speed', 1],
  ['Half', HALF],
  ['Quarter', HALF * HALF],
] as const;

function button(label: string, className: string, name = label): HTMLButtonElement {
  const made = document.createElement('button');

  made.type = 'button';
  made.className = className;
  made.textContent = label;

  if (name !== label) {
    made.setAttribute('aria-label', name);
  }

  return made;
}

/** A button that stays down while it is on. */
function latch(label: string, on: boolean, change: (on: boolean) => void): HTMLButtonElement {
  const made = button(label, 'latch');

  made.setAttribute('aria-pressed', String(on));
  made.addEventListener('click', () => {
    const next = made.getAttribute('aria-pressed') !== 'true';

    made.setAttribute('aria-pressed', String(next));
    change(next);
  });

  return made;
}

export function projector(
  place: HTMLElement,
  options: {
    readonly desk: SoundDesk;
    /** Whether the sounds are on to begin with. */
    readonly loud: boolean;
    /** Whether a clip begins again when it is over. */
    readonly again: boolean;
    /** The tester wants to know more about a sound of this clip. */
    pick(sound: string): void;
  },
): Projector {
  const { desk } = options;
  const screen = document.createElement('canvas');
  const caption = document.createElement('p');
  const track = document.createElement('div');
  const ticks = document.createElement('div');
  const position = document.createElement('input');
  const transport = document.createElement('div');
  const toggle = button('Play', 'play');
  const back = button('<', 'secondary', 'One picture back');
  const next = button('>', 'secondary', 'One picture on');
  const speed = document.createElement('select');
  const heard = document.createElement('div');
  const chips = new Map<string, HTMLButtonElement>();
  const held = new Set<string>();
  let { loud, again } = options;
  let clip: Clip | undefined;
  let shot: Shot = { left: 0, width: 1, height: 1 };
  let frame = 0;
  let request: number | undefined;
  /** Counts the starts, so that one that had to wait for the speaker knows whether it still counts. */
  let starts = 0;

  screen.className = 'film-screen';
  screen.setAttribute('role', 'img');
  screen.setAttribute('aria-label', 'The animation');
  caption.className = 'caption';
  caption.setAttribute('role', 'status');
  track.className = 'track';
  ticks.className = 'ticks';
  position.type = 'range';
  position.min = '0';
  position.value = '0';
  position.setAttribute('aria-label', 'Position');
  speed.setAttribute('aria-label', 'Speed');
  speed.append(...SPEEDS.map(([label, rate]) => new Option(label, String(rate))));
  transport.className = 'transport';
  heard.className = 'heard';
  heard.setAttribute('role', 'group');
  heard.setAttribute('aria-label', 'Sounds in this clip');
  track.append(ticks, position);

  function draw(at: number): void {
    frame = at;
    position.value = String(at);
    paint(screen, clip?.frames[at] ?? [], shot);
  }

  function light(name: string): void {
    const chip = chips.get(name);

    chip?.classList.add('lit');
    setTimeout(() => chip?.classList.remove('lit'), LIT_MS);
  }

  function endHeld(): void {
    for (const name of held) {
      desk.stop(name);
    }

    held.clear();
  }

  /** What comes with the pictures after one and up to another. */
  function listen(after: number, upTo: number): void {
    for (const { cue, frame: at, ends } of clip?.sounds ?? []) {
      if (at <= after || at > upTo) {
        continue;
      }

      if (ends) {
        held.delete(cue.name);

        if (loud) {
          desk.stop(cue.name);
        }
      } else {
        light(cue.name);

        if (loud) {
          desk.play(cue.name);

          if (cue.loop) {
            held.add(cue.name);
          }
        }
      }
    }
  }

  function halt(): void {
    starts++;

    if (request !== undefined) {
      cancelAnimationFrame(request);
    }

    request = undefined;
    toggle.textContent = 'Play';
  }

  function pause(): void {
    halt();
    held.clear();
    desk.hush();
  }

  function roll(): void {
    if (!clip) {
      return;
    }

    const { frames, frameMs } = clip;
    let first = frame >= frames.length - 1 ? 0 : frame;
    let last = first - 1;
    let started = performance.now();

    draw(first);

    function tick(now: number): void {
      const passed = Math.floor((Math.max(0, now - started) * Number(speed.value)) / frameMs);
      const at = Math.min(frames.length - 1, first + passed);

      listen(last, at);
      last = at;
      draw(at);

      if (at === frames.length - 1) {
        endHeld();

        if (!again) {
          // A sound that is still ringing may ring out.
          halt();

          return;
        }

        first = 0;
        last = -1;
        started = now;
      }

      request = requestAnimationFrame(tick);
    }

    request = requestAnimationFrame(tick);
  }

  function play(): void {
    halt();

    if (!clip) {
      return;
    }

    const start = starts;

    toggle.textContent = 'Pause';

    if (!loud) {
      roll();

      return;
    }

    void desk.open().then(() => {
      if (start === starts) {
        roll();
      }
    });
  }

  function step(by: number): void {
    if (clip) {
      pause();
      const at = (frame + by + clip.frames.length) % clip.frames.length;

      draw(at);

      if (by > 0) {
        listen(at - 1, at);
      }
    }
  }

  toggle.addEventListener('click', () => {
    if (toggle.textContent === 'Pause') {
      pause();
    } else {
      play();
    }
  });
  back.addEventListener('click', () => {
    step(-1);
  });
  next.addEventListener('click', () => {
    step(1);
  });
  position.addEventListener('input', () => {
    pause();
    draw(position.valueAsNumber);
  });
  speed.addEventListener('change', () => {
    if (request !== undefined) {
      play();
    }
  });
  transport.append(
    toggle,
    back,
    next,
    track,
    speed,
    latch('Repeat', again, (on) => {
      again = on;
    }),
    latch('Sound', loud, (on) => {
      loud = on;

      if (on) {
        void desk.open();
      } else {
        held.clear();
        desk.hush();
      }
    }),
  );
  place.replaceChildren(screen, caption, transport, heard);

  return {
    show(loaded, framing) {
      pause();
      clip = loaded;
      shot = framing;
      frame = 0;
      const length = (loaded?.frames.length ?? 1) - 1;
      const starting = loaded?.sounds.filter(({ ends }) => !ends) ?? [];

      position.max = String(length);
      ticks.replaceChildren(
        ...starting.map(({ frame: at }) => {
          const tick = document.createElement('i');

          tick.style.setProperty('--at', String(at / Math.max(1, length)));

          return tick;
        }),
      );
      chips.clear();

      for (const { cue } of starting) {
        if (!chips.has(cue.name)) {
          const chip = button(titleOf(cue.name), 'chip');

          chip.addEventListener('click', () => {
            options.pick(cue.name);
          });
          chips.set(cue.name, chip);
        }
      }

      heard.replaceChildren(...chips.values());
      draw(0);
      play();
    },
    play,
    pause,
    repaint() {
      draw(frame);
    },
    say(text) {
      caption.textContent = text;
    },
  };
}
