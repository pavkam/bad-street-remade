import artwork from 'badstr/compiled-artwork.js';
import { requiredElement } from 'badstr/utils.js';
import { type Clip, entrance, exchange, solo, SOLO, TRIES } from './clips.js';
import { following, isOf, loop, paint, paintPicture, RING, STREET } from './film.js';
import { LOW_GRAB, type MoveName, moves, opponents } from './settings.js';
import { keeping, type Tile, tile } from './tiles.js';

/** Whoever is not a volunteer. */
export const BRAWLER = 'Brawler';
const ENTRANCE = 'On the street';
const DRAWINGS = 'All drawings';

const clips = new Map<string, () => Promise<Clip>>();

/** The clip of this name, made once. */
function kept(name: string, make: () => Promise<Clip>): () => Promise<Clip> {
  const known = clips.get(name) ?? keeping(make);

  clips.set(name, known);

  return known;
}

/** The move on a volunteer. */
export const exchangeOf = (move: MoveName, name: string): (() => Promise<Clip>) =>
  kept(`${move} on ${name}`, () => exchange(move, name));

/** A volunteer by himself: he walks in and does what he does. */
export function portrait(name: string): Tile {
  const unit = opponents[name]?.name ?? 'player';

  return tile(name, {
    load:
      name === BRAWLER
        ? kept('Walk', () => solo('Walk'))
        : kept(`${name} comes in`, () => entrance(name)),
    shot: following(unit),
    only: isOf(unit),
  });
}

/** Watch any fighter, on his own or on the wrong end of a move, one drawing at a time if need be. */
export function filmRoom(): { open(name: string, act?: MoveName): void } {
  const dialog = requiredElement('#film-room', HTMLDialogElement);
  const cast = requiredElement('#film-cast', HTMLDivElement);
  const acts = requiredElement('#film-acts', HTMLDivElement);
  const screen = requiredElement('#film-screen', HTMLCanvasElement);
  const drawings = requiredElement('#film-drawings', HTMLDivElement);
  const controls = requiredElement('#film-controls', HTMLDivElement);
  const caption = requiredElement('#film-caption', HTMLElement);
  const toggle = requiredElement('#film-play', HTMLButtonElement);
  const position = requiredElement('#film-position', HTMLInputElement);
  const speed = requiredElement('#film-speed', HTMLSelectElement);
  const portraits = new Map<string, Tile>();
  let fighter = BRAWLER;
  let act = ENTRANCE;
  let clip: Clip | undefined;
  let frame = 0;
  /** Counts what was asked for, so that a clip that comes too late is not shown. */
  let takes = 0;
  let stop: (() => void) | undefined;

  function draw(at: number): void {
    frame = at;
    position.value = String(at);
    paint(screen, clip?.frames[at] ?? [], act === ENTRANCE ? STREET : RING);
  }

  function halt(): void {
    stop?.();
    stop = undefined;
    toggle.textContent = 'Play';
  }

  function run(): void {
    if (clip) {
      stop?.();
      stop = loop({ ...clip, frameMs: clip.frameMs / Number(speed.value) }, draw, frame);
      toggle.textContent = 'Pause';
    }
  }

  function step(by: number): void {
    if (clip) {
      halt();
      draw((frame + by + clip.frames.length) % clip.frames.length);
    }
  }

  function source(): () => Promise<Clip> {
    if (fighter === BRAWLER) {
      return kept(act, () => solo(act as MoveName | keyof typeof SOLO));
    }

    return act === ENTRANCE
      ? kept(`${fighter} comes in`, () => entrance(fighter))
      : exchangeOf(act as MoveName, fighter);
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

    caption.textContent =
      pictures.length === 0
        ? `${fighter} has no drawings. That is the whole idea.`
        : `${String(pictures.length)} drawings of ${fighter}.`;
  }

  function show(next: string): void {
    const still = next === DRAWINGS;

    act = next;
    takes++;
    halt();
    clip = undefined;
    drawings.hidden = !still;
    screen.hidden = still;
    controls.hidden = still;

    for (const button of acts.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.textContent === next));
    }

    if (still) {
      showDrawings();

      return;
    }

    const take = takes;

    draw(0);
    caption.textContent = 'Setting up the shot…';
    void source()().then((loaded) => {
      // Somebody quicker than the camera has chosen something else, or gone home.
      if (dialog.open && take === takes) {
        clip = loaded;
        frame = 0;
        position.max = String(loaded.frames.length - 1);
        caption.textContent = describe(loaded);
        run();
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

  toggle.addEventListener('click', () => {
    if (stop) {
      halt();
    } else {
      run();
    }
  });
  requiredElement('#film-back', HTMLButtonElement).addEventListener('click', () => {
    step(-1);
  });
  requiredElement('#film-next', HTMLButtonElement).addEventListener('click', () => {
    step(1);
  });
  position.addEventListener('input', () => {
    halt();
    draw(position.valueAsNumber);
  });
  speed.addEventListener('change', () => {
    if (stop) {
      run();
    }
  });
  dialog.addEventListener('close', halt);
  window.addEventListener('resize', () => {
    if (dialog.open && !drawings.hidden) {
      showDrawings();
    } else if (dialog.open) {
      draw(frame);
    }
  });

  return {
    open(name, first) {
      dialog.showModal();
      choose(name, first);
    },
  };
}
