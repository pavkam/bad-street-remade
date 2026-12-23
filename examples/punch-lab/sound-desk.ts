import { browserAudioSink } from 'badstr/audio/browser-audio-sink.js';
import { synthesizer } from 'badstr/audio/synthesizer.js';
import { GameParameters } from 'badstr/parameters.js';
import { AUDIO_POLL_MS } from 'badstr/audio/time.js';
import recordings from 'badstr/compiled-sounds.js';
import type { Cue } from 'badstr/audio/index.js';
import type { Patch } from 'badstr/audio/percussion.js';
import { renderedCue, type Score } from 'badstr/sounds/effects/index.js';
import { scores } from 'badstr/sounds/effects/scores.js';
import * as sounds from 'badstr/sounds/index.js';
import { ok } from 'badstr/utils.js';

/** What a sound is made from: a pitched score or a percussive patch. */
export type Recipe = Score | Patch;

/** Plays the game's sounds for the lab, with the tester's changes. The game's own stay as they are. */
export interface SoundDesk {
  /** Whether this browser can play anything. */
  readonly available: boolean;
  /** Every sound by name, in the order of the game's list. */
  readonly names: readonly string[];
  /** Get ready to be heard. A browser waits for a click first, but never for long here. */
  open(): Promise<void>;
  /** Fall silent and let the speaker go. */
  close(): void;
  play(name: string): void;
  stop(name: string): void;
  /** End every sound but the music. */
  hush(): void;
  loops(name: string): boolean;
  readonly music: boolean;
  /** Start or stop the street theme under the sounds. */
  toggleMusic(): void;
  recipe(name: string): Recipe;
  changed(name: string): boolean;
  /** Play this from now on. Without a recipe the game's own comes back. */
  change(name: string, recipe?: Recipe): void;
}

/** How long to wait for a browser that has not made up its mind about sound. */
const PATIENCE_MS = 400;

/** `heavy-punch` as a title: Heavy punch. */
export function titleOf(name: string): string {
  const words = name.replaceAll('-', ' ');

  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function soundDesk(): SoundDesk {
  const shipped = new Map<string, Cue>();
  const changes = new Map<string, { readonly recipe: Recipe; readonly cue: Cue }>();
  const sink = browserAudioSink(recordings);
  let theme: number | undefined;

  for (const sound of Object.values(sounds)) {
    const cue = 'cue' in sound ? sound.cue : sound;

    if ('priority' in cue) {
      shipped.set(cue.name, cue);
    }
  }

  function original(name: string): Cue {
    const cue = shipped.get(name);

    ok(cue, 'The game has this sound');

    return cue;
  }

  const cueOf = (name: string): Cue => changes.get(name)?.cue ?? original(name);

  function endMusic(): void {
    window.clearInterval(theme);
    theme = undefined;
    sink.silence();
  }

  return {
    available: typeof AudioContext !== 'undefined',
    names: [...shipped.keys()],
    async open() {
      await Promise.race([
        sink.activate(),
        new Promise((resolve) => {
          setTimeout(resolve, PATIENCE_MS);
        }),
      ]);
    },
    close() {
      endMusic();
      void sink.close();
    },
    play(name) {
      sink.play?.(cueOf(name));
    },
    stop(name) {
      sink.stop?.(cueOf(name));
    },
    hush() {
      sink.stopAll?.();
    },
    loops: (name) => original(name).loop === true,
    get music() {
      return theme !== undefined;
    },
    toggleMusic() {
      if (theme !== undefined) {
        endMusic();

        return;
      }

      const player = synthesizer(sink);

      player.enqueue(sounds.streetTheme, GameParameters.clock.musicRate);
      player.playMusic();
      const advance = player.timer(performance.now());

      theme = window.setInterval(() => {
        advance(performance.now());
      }, AUDIO_POLL_MS);
    },
    recipe(name) {
      const recipe = changes.get(name)?.recipe ?? scores[name];

      ok(recipe, `${name} has a score`);

      return recipe;
    },
    changed: (name) => changes.has(name),
    change(name, recipe) {
      const cue = original(name);

      if (recipe) {
        // It sits in the mix where the recording does.
        changes.set(name, { recipe, cue: { ...cue, ...renderedCue(name, recipe, cue) } });
      } else {
        changes.delete(name);
      }
    },
  };
}
