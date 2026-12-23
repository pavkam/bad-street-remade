import type { Clip, Heard } from './clips.js';
import { dropdown, fill } from './controls.js';
import { paint, type Shot } from './film.js';
import { type SoundDesk, titleOf } from './sound-desk.js';

/** Shows a clip on a screen, with its sounds and the buttons to look at it closely. */
export interface Projector {
  /**
   * Load a clip and start it, or clear the screen until there is one. The sound that was picked, if
   * one was, can be heard by itself.
   */
  show(clip: Clip | undefined, shot: Shot, picked?: Pick<Heard, 'cue' | 'reason'>): void;
  play(): void;
  pause(): void;
  /** Draw the same picture again after the size has changed. */
  repaint(): void;
  /** The line under the screen. */
  say(text: string): void;
}

/** How long the lamp of a sound stays lit. */
const LIT_MS = 300;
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
    /** Whether a sound is picked to go with each clip, and heard alone unless the tester wants them all. */
    readonly picks: boolean;
    /** Whether a clip begins again when it is over. */
    readonly again: boolean;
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
  const back = button('<', 'step', 'One picture back');
  const next = button('>', 'step', 'One picture on');
  const speed = dropdown(
    'Speed',
    SPEEDS.map(([label, rate]) => [String(rate), label]),
    () => {
      if (request !== undefined) {
        play();
      }
    },
  );
  const held = new Set<string>();
  const heard = document.createElement('div');
  const lamps = new Map<string, HTMLElement>();
  /** With a sound to pick, the sounds are on to begin with. */
  let loud = options.picks;
  let alone = options.picks;
  let picked: Pick<Heard, 'cue' | 'reason'> | undefined;
  let { again } = options;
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
  speed.value = '1';
  transport.className = 'transport';
  heard.className = 'heard';
  heard.setAttribute('role', 'group');
  heard.setAttribute('aria-label', 'Sounds in this clip');
  track.append(ticks, position);

  function draw(at: number): void {
    frame = at;
    position.value = String(at);
    fill(position);
    paint(screen, clip?.frames[at] ?? [], shot);
  }

  /** Whether this one is left out while the picked sound is heard by itself. */
  function muted({ cue, reason, ends }: Heard): boolean {
    return (
      alone && picked !== undefined && (cue !== picked.cue || (!ends && reason !== picked.reason))
    );
  }

  function light(name: string): void {
    const lamp = lamps.get(name);

    lamp?.classList.add('lit');
    setTimeout(() => lamp?.classList.remove('lit'), LIT_MS);
  }

  /** A mark for each sound where it begins, and a lamp that says which one it is. */
  function label(): void {
    const starting = clip?.sounds.filter(({ ends }) => !ends) ?? [];
    const length = Math.max(1, (clip?.frames.length ?? 1) - 1);

    ticks.replaceChildren(
      ...starting.map((sound) => {
        const tick = document.createElement('i');

        tick.style.setProperty('--at', String(sound.frame / length));
        tick.classList.toggle('muted', muted(sound));

        return tick;
      }),
    );
    lamps.clear();

    for (const sound of starting) {
      const { name } = sound.cue;
      const lamp = lamps.get(name) ?? document.createElement('span');

      lamp.textContent = titleOf(name);
      // One sound can come twice, and only one of the two be the one that was picked.
      lamp.classList.toggle('muted', starting.filter(({ cue }) => cue === sound.cue).every(muted));
      lamps.set(name, lamp);
    }

    heard.replaceChildren(...lamps.values());
  }

  function endHeld(): void {
    for (const name of held) {
      desk.stop(name);
    }

    held.clear();
  }

  /** What comes with the pictures after one and up to another. */
  function listen(after: number, upTo: number): void {
    for (const sound of clip?.sounds ?? []) {
      const { cue, frame: at, ends } = sound;

      if (at <= after || at > upTo || muted(sound)) {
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
  transport.append(
    toggle,
    back,
    next,
    track,
    speed.element,
    latch('Repeat', again, (on) => {
      again = on;
    }),
    options.picks
      ? latch('Only this sound', alone, (on) => {
          // A held sound that is now left out would never hear its end.
          pause();
          alone = on;
          label();
          play();
        })
      : latch('Sound', loud, (on) => {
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
    show(loaded, framing, sound) {
      pause();
      clip = loaded;
      shot = framing;
      picked = sound;
      frame = 0;
      position.max = String((loaded?.frames.length ?? 1) - 1);
      label();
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
