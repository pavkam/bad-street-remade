import type { Patch } from 'badstr/audio/percussion.js';
import type { Score } from 'badstr/sounds/effects/index.js';
import { requiredElement } from 'badstr/utils.js';
import { portrait, type Room } from './film-room.js';
import { RING } from './film.js';
import { projector } from './projector.js';
import { BRAWLER, opponents } from './settings.js';
import { type SoundDesk, titleOf } from './sound-desk.js';
import { type SoundScene, soundScenes } from './sound-scenes.js';
import type { Tile } from './tiles.js';

const EVERYONE = 'Everyone';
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

function waveSelector(wave: string, index: number): HTMLLabelElement {
  const label = document.createElement('label');
  const select = document.createElement('select');

  select.append(...WAVES.map((shape) => new Option(shape, shape.toLowerCase())));
  select.value = wave;
  label.append(`Part ${String(index + 1)}`, select);

  return label;
}

/** Hear any sound of the game at the moments it is made for, and change how it is made. */
export function soundRoom(desk: SoundDesk): Room & { open(sound?: string, who?: string): void } {
  const cast = requiredElement('#sound-cast', HTMLDivElement);
  const everyone = requiredElement('#sound-everyone', HTMLButtonElement);
  const list = requiredElement('#sound-list', HTMLDivElement);
  const moments = requiredElement('#sound-moments', HTMLDivElement);
  const title = requiredElement('#sound-name', HTMLElement);
  const alone = requiredElement('#trigger', HTMLButtonElement);
  const theme = requiredElement('#theme', HTMLButtonElement);
  const level = requiredElement('#level', HTMLInputElement);
  const value = requiredElement('#level-value', HTMLOutputElement);
  const parts = requiredElement('#voices', HTMLDivElement);
  const reset = requiredElement('#reset-sound', HTMLButtonElement);
  const portraits = new Map<string, Tile>();
  const entries = new Map<string, HTMLButtonElement>();
  let scenes: Awaited<ReturnType<typeof soundScenes>> | undefined;
  let open = false;
  let fighter = BRAWLER;
  let sound = 'punch';
  /** The held sound that plays by itself until it is let go. */
  let holding: string | undefined;
  const film = projector(requiredElement('#sound-booth', HTMLDivElement), {
    desk,
    loud: true,
    again: false,
    pick: (name) => {
      choose(name);
    },
  });

  const scenesOf = (name: string): readonly SoundScene[] => scenes?.get(name) ?? [];

  function letGo(): void {
    if (holding !== undefined) {
      desk.stop(holding);
    }

    holding = undefined;
    alone.textContent = 'Just the sound';
  }

  function showMixer(): void {
    const recipe = desk.recipe(sound);
    const gainDb = recipe.gainDb ?? 0;

    title.textContent = titleOf(sound);
    level.value = String(gainDb);
    value.value = `${gainDb > 0 ? '+' : ''}${String(gainDb)} dB`;
    reset.disabled = !desk.changed(sound);
    entries.get(sound)?.classList.toggle('changed', desk.changed(sound));
  }

  function showParts(): void {
    const recipe = desk.recipe(sound);

    // A percussive sound is shaped in its JSON file: it has no waveforms to pick here.
    parts.replaceChildren(
      ...('layers' in recipe
        ? []
        : recipe.parts.map(({ wave }, index) => waveSelector(wave, index))),
    );
  }

  function edit(): void {
    const waves = parts.querySelectorAll('select');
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
              wave: waves.item(index).value,
            })),
          },
    );
    showMixer();
  }

  function watch(scene: SoundScene | undefined): void {
    letGo();

    for (const [index, button] of [...moments.querySelectorAll('button')].entries()) {
      button.setAttribute('aria-pressed', String(scenesOf(sound)[index] === scene));
    }

    film.say(scene ? `${scene.reason.charAt(0).toUpperCase()}${scene.reason.slice(1)}.` : '');
    film.show(scene?.clip, scene?.shot ?? RING);
  }

  function choose(name: string, who = fighter): void {
    sound = name;

    for (const [each, button] of entries) {
      button.setAttribute('aria-pressed', String(each === name));
    }

    entries.get(name)?.scrollIntoView({ block: 'nearest' });
    showMixer();
    showParts();
    moments.replaceChildren(
      ...scenesOf(name).map((scene) => {
        const button = document.createElement('button');
        const doer = document.createElement('strong');

        button.type = 'button';
        doer.textContent = scene.who;
        button.append(doer, scene.reason);
        button.addEventListener('click', () => {
          watch(scene);
        });

        return button;
      }),
    );
    watch(scenesOf(name).find((scene) => scene.who === who) ?? scenesOf(name)[0]);
  }

  /** List what this fighter is heard doing, or everything. */
  function listFor(name: string): void {
    fighter = name;
    everyone.setAttribute('aria-pressed', String(name === EVERYONE));

    for (const [each, { select }] of portraits) {
      select(each === name);
    }

    entries.clear();

    const everything = desk.names.map((each) => ({
      each,
      doers: [...new Set(scenesOf(each).map(({ who }) => who))],
    }));

    // What nobody else is heard doing comes first.
    if (name !== EVERYONE) {
      everything.sort((a, b) => a.doers.length - b.doers.length);
    }

    for (const { each, doers } of everything) {
      if (name === EVERYONE || doers.includes(name)) {
        const button = document.createElement('button');
        const about = document.createElement('small');

        button.type = 'button';
        about.textContent = doers.join(', ');
        button.append(titleOf(each), about);
        button.classList.toggle('changed', desk.changed(each));
        button.addEventListener('click', () => {
          choose(each);
        });
        entries.set(each, button);
      }
    }

    list.replaceChildren(...entries.values());
  }

  function visit(name: string): void {
    listFor(name);

    // Before the moments are known there is nobody to list. Whoever is picked by then is shown.
    if (!scenes) {
      return;
    }

    choose(entries.has(sound) ? sound : ([...entries.keys()][0] ?? sound));
  }

  for (const name of [BRAWLER, ...Object.keys(opponents)]) {
    const card = portrait(name);

    portraits.set(name, card);
    cast.append(card.button);
    card.button.addEventListener('click', () => {
      visit(name);
    });
  }

  everyone.addEventListener('click', () => {
    visit(EVERYONE);
  });
  level.min = String(-MOST_LEVEL_DB);
  level.max = String(MOST_LEVEL_DB);
  level.addEventListener('input', edit);
  parts.addEventListener('change', edit);

  // Hear a change where it belongs as soon as it is made.
  for (const control of [level, parts]) {
    control.addEventListener('change', () => {
      film.play();
    });
  }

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
    open(name = sound, who = fighter) {
      function start(): void {
        const doers = scenesOf(name).map((scene) => scene.who);

        listFor(who === EVERYONE || doers.includes(who) ? who : (doers[0] ?? EVERYONE));
        choose(name);
      }

      open = true;
      fighter = who;

      if (scenes) {
        start();

        return;
      }

      film.say('Going through everybody’s moves…');
      void soundScenes().then((found) => {
        scenes = found;

        // The tester may have left, or picked somebody else, in the meantime.
        if (open && fighter === who) {
          start();
        } else if (open) {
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
