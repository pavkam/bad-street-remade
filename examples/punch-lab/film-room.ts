import artwork from 'badstr/compiled-artwork.js';
import { requiredElement } from 'badstr/utils.js';
import { type Clip, SOLO, TRIES } from './clips.js';
import { following, isOf, paintPicture, RING, STREET } from './film.js';
import { entranceOf, exchangeOf, soloOf } from './library.js';
import { projector } from './projector.js';
import { BRAWLER, LOW_GRAB, type MoveName, moves, opponents } from './settings.js';
import type { SoundDesk } from './sound-desk.js';
import { type Tile, tile } from './tiles.js';

const ENTRANCE = 'On the street';
const DRAWINGS = 'All drawings';

/** A volunteer by himself: he walks in and does what he does. */
export function portrait(name: string): Tile {
  const unit = opponents[name]?.name ?? 'player';

  return tile(name, {
    load: name === BRAWLER ? soloOf('Walk') : entranceOf(name),
    shot: following(unit),
    only: isOf(unit),
  });
}

/** A room beside the ring. It is quiet while it is shut. */
export interface Room {
  shut(): void;
  repaint(): void;
}

/** Watch any fighter, on his own or on the wrong end of a move, one drawing at a time if need be. */
export function filmRoom(
  desk: SoundDesk,
  pick: (sound: string, who: string) => void,
): Room & { open(name: string): void } {
  const cast = requiredElement('#film-cast', HTMLDivElement);
  const acts = requiredElement('#film-acts', HTMLDivElement);
  const booth = requiredElement('#film-booth', HTMLDivElement);
  const drawings = requiredElement('#film-drawings', HTMLDivElement);
  const count = requiredElement('#film-count', HTMLElement);
  const portraits = new Map<string, Tile>();
  let fighter = BRAWLER;
  let act = ENTRANCE;
  let open = false;
  /** Counts what was asked for, so that a clip that comes too late is not shown. */
  let takes = 0;
  const film = projector(booth, {
    desk,
    loud: false,
    again: true,
    pick(sound) {
      pick(sound, act === ENTRANCE ? fighter : BRAWLER);
    },
  });

  function source(): () => Promise<Clip> {
    if (fighter === BRAWLER) {
      return soloOf(act as MoveName | keyof typeof SOLO);
    }

    return act === ENTRANCE ? entranceOf(fighter) : exchangeOf(act as MoveName, fighter);
  }

  function describe({ landed }: Clip): string {
    if (fighter === BRAWLER) {
      return act;
    }

    if (act === ENTRANCE) {
      return `${fighter} meets a brawler who stands and waits.`;
    }

    return landed
      ? `${act} on ${fighter}: it lands.`
      : `${act} on ${fighter}: no luck in ${String(TRIES)} tries.`;
  }

  function showDrawings(): void {
    const folder = fighter === BRAWLER ? 'player' : (opponents[fighter]?.name ?? '');
    const pictures = [...artwork.sprites].filter(([name]) => name.startsWith(`${folder}/`));
    const canvases = pictures.map(([name, picture]) => {
      const figure = document.createElement('figure');
      const canvas = document.createElement('canvas');
      const label = document.createElement('figcaption');

      label.textContent = name.slice(folder.length + 1).replaceAll('-', ' ');
      figure.append(canvas, label);

      return { figure, draw: () => paintPicture(canvas, picture) };
    });

    drawings.replaceChildren(...canvases.map(({ figure }) => figure));

    for (const each of canvases) {
      each.draw();
    }

    count.textContent =
      pictures.length === 0
        ? `${fighter} has no drawings. That is the whole idea.`
        : `${String(pictures.length)} drawings of ${fighter}.`;
  }

  function show(next: string): void {
    const still = next === DRAWINGS;

    act = next;
    takes++;
    film.show(undefined, RING);
    drawings.hidden = !still;
    count.hidden = !still;
    booth.hidden = still;

    for (const button of acts.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.textContent === next));
    }

    if (still) {
      showDrawings();

      return;
    }

    const take = takes;

    film.say('Setting up the shot…');
    void source()().then((loaded) => {
      // Somebody quicker than the camera has chosen something else, or gone home.
      if (open && take === takes) {
        film.say(describe(loaded));
        film.show(loaded, act === ENTRANCE ? STREET : RING);
      }
    });
  }

  function choose(name: string, first?: string): void {
    fighter = name;

    for (const [each, { select }] of portraits) {
      select(each === name);
    }

    const own = name === BRAWLER ? Object.keys(SOLO) : [ENTRANCE];
    const names = [...own, ...Object.keys(moves), LOW_GRAB, DRAWINGS];

    acts.replaceChildren(
      ...names.map((label) => {
        const button = document.createElement('button');

        button.type = 'button';
        button.textContent = label;
        button.addEventListener('click', () => {
          show(label);
        });

        return button;
      }),
    );
    show(first !== undefined && names.includes(first) ? first : (own[0] ?? ENTRANCE));
  }

  for (const name of [BRAWLER, ...Object.keys(opponents)]) {
    const card = portrait(name);

    portraits.set(name, card);
    cast.append(card.button);
    card.button.addEventListener('click', () => {
      // Stay with the same move, to see what it does to one after another.
      choose(name, act);
    });
  }

  return {
    open(name) {
      open = true;
      choose(name);
    },
    shut() {
      open = false;
      film.pause();
    },
    repaint() {
      for (const { repaint } of portraits.values()) {
        repaint();
      }

      if (drawings.hidden) {
        film.repaint();
      } else {
        showDrawings();
      }
    },
  };
}
