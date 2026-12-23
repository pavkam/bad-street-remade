import type { Patch } from 'badstr/audio/percussion.js';
import type { Score } from 'badstr/sounds/effects/index.js';
import { requiredElement } from 'badstr/utils.js';
import { type Dropdown, dropdown, fill } from './controls.js';
import { portrait, type Room } from './film-room.js';
import { projector } from './projector.js';
import { BRAWLER, opponents } from './settings.js';
import { type SoundDesk, titleOf } from './sound-desk.js';
import { type SoundScene, soundScenes } from './sound-scenes.js';
import type { Tile } from './tiles.js';

/** The most a sound can be raised or lowered, in decibels. */
const MOST_LEVEL_DB = 12;
const WAVES = ['Square', 'Triangle', 'Sine', 'Sawtooth'] as const;

function save(name: string, recipe: Score | Patch): void {
  const link = document.createElement('a');
  const json = new Blob([`${JSON.stringify(recipe, null, 2)}\n`], { type: 'application/json' });

  link.href = URL.createObjectURL(json);
  link.download = `${name}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}

function waveSelector(wave: string, index: number, change: () => void): Dropdown {
  const selector = dropdown(
    `Part ${String(index + 1)}`,
    WAVES.map((shape) => [shape.toLowerCase(), shape]),
    change,
  );

  selector.value = wave;

  return selector;
}

/** Pick a fighter, hear each of his sounds at the moment he makes it, and change how it is made. */
export function soundRoom(desk: SoundDesk): Room & { open(): void } {
  const cast = requiredElement('#sound-cast', HTMLDivElement);
  const list = requiredElement('#sound-list', HTMLDivElement);
  const title = requiredElement('#sound-name', HTMLElement);
  const alone = requiredElement('#trigger', HTMLButtonElement);
  const theme = requiredElement('#theme', HTMLButtonElement);
  const level = requiredElement('#level', HTMLInputElement);
  const value = requiredElement('#level-value', HTMLOutputElement);
  const parts = requiredElement('#voices', HTMLDivElement);
  const reset = requiredElement('#reset-sound', HTMLButtonElement);
  const portraits = new Map<string, Tile>();
  /** The moments of the fighter who is picked. He can make one sound at several. */
  const entries = new Map<SoundScene, HTMLButtonElement>();
  let waves: readonly Dropdown[] = [];
  let scenes: Awaited<ReturnType<typeof soundScenes>> | undefined;
  let open = false;
  let fighter = BRAWLER;
  let sound = 'punch';
  /** The held sound that plays by itself until it is let go. */
  let holding: string | undefined;
  const film = projector(requiredElement('#sound-booth', HTMLDivElement), {
    desk,
    picks: true,
    again: false,
  });

  function letGo(): void {
    if (holding !== undefined) {
      desk.stop(holding);
    }

    holding = undefined;
    alone.textContent = 'Hear it';
  }

  function showMixer(): void {
    const recipe = desk.recipe(sound);
    const gainDb = recipe.gainDb ?? 0;

    title.textContent = titleOf(sound);
    level.value = String(gainDb);
    fill(level);
    value.value = `${gainDb > 0 ? '+' : ''}${String(gainDb)} dB`;
    reset.disabled = !desk.changed(sound);

    for (const [{ cue }, entry] of entries) {
      entry.classList.toggle('changed', desk.changed(cue.name));
    }
  }

  function showParts(): void {
    const recipe = desk.recipe(sound);

    // A percussive sound is shaped in its JSON file: it has no waveforms to pick here.
    waves =
      'layers' in recipe
        ? []
        : recipe.parts.map(({ wave }, index) =>
            waveSelector(wave, index, () => {
              edit();
              film.play();
            }),
          );
    parts.replaceChildren(
      ...waves.map(({ element }, index) => {
        const part = document.createElement('div');

        part.append(`Part ${String(index + 1)}`, element);

        return part;
      }),
    );
  }

  function edit(): void {
    const recipe = desk.recipe(sound);
    const gainDb = level.valueAsNumber;

    letGo();
    desk.change(
      sound,
      'layers' in recipe
        ? { ...recipe, gainDb }
        : {
            ...recipe,
            gainDb,
            parts: recipe.parts.map((part, index) => ({
              ...part,
              wave: waves[index]?.value ?? part.wave,
            })),
          },
    );
    showMixer();
  }

  function choose(scene: SoundScene): void {
    letGo();
    sound = scene.cue.name;

    for (const [each, entry] of entries) {
      entry.setAttribute('aria-pressed', String(each === scene));
    }

    showMixer();
    showParts();
    film.say(`${scene.reason.charAt(0).toUpperCase()}${scene.reason.slice(1)}.`);
    film.show(scene.clip, scene.shot, scene);
  }

  function visit(name: string): void {
    fighter = name;

    for (const [each, { select }] of portraits) {
      select(each === name);
    }

    // Before the moments are known there is nothing to list. Whoever is picked by then is shown.
    if (!scenes) {
      return;
    }

    // What nobody else is heard doing comes first.
    const doers = (made: readonly SoundScene[]): number => new Set(made.map(({ who }) => who)).size;
    const his = [...scenes.values()]
      .sort((a, b) => doers(a) - doers(b))
      .flatMap((made) => made.filter(({ who }) => who === name));

    entries.clear();

    for (const scene of his) {
      const entry = document.createElement('button');
      const about = document.createElement('small');

      entry.type = 'button';
      // One sound can serve several moves. Each then goes by the move, with the sound's name below.
      const shared = his.filter(({ cue }) => cue === scene.cue).length > 1;

      about.textContent = shared ? `sound: ${titleOf(scene.cue.name)}` : scene.reason;
      entry.append(titleOf(shared ? scene.reason : scene.cue.name), about);
      entry.addEventListener('click', () => {
        choose(scene);
      });
      entries.set(scene, entry);
    }

    list.replaceChildren(...entries.values());

    const [first] = his;
    const again = his.find(({ cue }) => cue.name === sound) ?? first;

    if (again) {
      choose(again);
      entries.get(again)?.scrollIntoView({ block: 'nearest' });
    }
  }

  for (const name of [BRAWLER, ...Object.keys(opponents)]) {
    const card = portrait(name);

    portraits.set(name, card);
    cast.append(card.button);
    card.button.addEventListener('click', () => {
      visit(name);
    });
  }

  level.min = String(-MOST_LEVEL_DB);
  level.max = String(MOST_LEVEL_DB);
  level.addEventListener('input', edit);
  // Hear a change where it belongs as soon as it is made.
  level.addEventListener('change', () => {
    film.play();
  });

  reset.addEventListener('click', () => {
    letGo();
    desk.change(sound);
    showMixer();
    showParts();
    film.play();
  });
  requiredElement('#save-sound', HTMLButtonElement).addEventListener('click', () => {
    save(sound, desk.recipe(sound));
  });
  alone.addEventListener('click', () => {
    const held = holding !== undefined;

    film.pause();
    letGo();

    if (held) {
      return;
    }

    if (desk.loops(sound)) {
      holding = sound;
      alone.textContent = 'Let go';
    }

    void desk.open().then(() => {
      desk.play(sound);
    });
  });
  theme.addEventListener('click', () => {
    void desk.open().then(() => {
      // The room may have been left while the browser made up its mind.
      if (open) {
        desk.toggleMusic();
        theme.setAttribute('aria-pressed', String(desk.music));
      }
    });
  });

  return {
    open() {
      open = true;
      visit(fighter);

      if (scenes) {
        return;
      }

      film.say('Going through everybody’s moves…');
      void soundScenes().then((found) => {
        scenes = found;

        // The tester may have left, or picked somebody else, in the meantime.
        if (open) {
          visit(fighter);
        }
      });
    },
    shut() {
      open = false;
      letGo();
      film.pause();
      desk.close();
      theme.setAttribute('aria-pressed', 'false');
    },
    repaint() {
      for (const { repaint } of portraits.values()) {
        repaint();
      }

      film.repaint();
    },
  };
}
