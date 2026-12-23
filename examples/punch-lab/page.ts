import { browserGame } from 'badstr/browser-game.js';
import { requiredElement } from 'badstr/utils.js';
import type { EntrySide } from 'badstr/units/entry.js';
import type { Game } from 'badstr/game/index.js';
import { exchangeOf, filmRoom, portrait } from './film-room.js';
import { FIGHT, paintView } from './film.js';
import { LOW_GRAB, type MoveName, moves, opponents, settings } from './settings.js';
import { soundCheck } from './sound-check.js';
import { stagesWith, stops } from './stops.js';
import { punchLab } from './street.js';
import { type Film, type Tile, tile } from './tiles.js';

type Direction = keyof typeof settings.attacks;

type Move = keyof typeof moves;

/** He has it coming, and he takes every move. */
const VICTIM = 'Pimp';
const FIRST_OPPONENT = 'Thug';
const NO_MOVE = 'No move';
/** How far into a street its picture is taken: past the wall it opens on. */
const VIEW_FROM = 0.06;

const canvas = requiredElement('#game', HTMLCanvasElement);
const volunteers = requiredElement('#volunteers', HTMLDivElement);
const end = requiredElement('#end', HTMLButtonElement);
const feedback = requiredElement('#feedback', HTMLElement);
const sides: Readonly<Record<EntrySide, HTMLButtonElement>> = {
  left: requiredElement('#from-left', HTMLButtonElement),
  right: requiredElement('#from-right', HTMLButtonElement),
};
const lab = punchLab((message) => {
  feedback.textContent = message;
});
let active: Game | undefined;
let opponent = FIRST_OPPONENT;

/** The keys belong to the ring while a run is on, whatever was clicked last. */
function backToTheRing(): void {
  if (active) {
    canvas.focus();
  }
}

/** Whether a click came from a pointer. The keyboard presses a button without leaving it. */
const byPointer = (event: MouseEvent): boolean => event.detail > 0;

// The volunteers.

const cards = new Map(Object.keys(opponents).map((name) => [name, portrait(name)]));

function choose(name: string): void {
  opponent = name;

  for (const [each, { select }] of cards) {
    select(each === name);
  }

  for (const [side, button] of Object.entries(sides)) {
    button.disabled = !active || !Object.hasOwn(opponents[name]?.entries ?? {}, side);
  }
}

for (const [name, { button }] of cards) {
  volunteers.append(button);
  button.addEventListener('click', (event) => {
    choose(name);

    if (byPointer(event)) {
      backToTheRing();
    }
  });
}

for (const [side, button] of Object.entries(sides)) {
  button.addEventListener('click', () => {
    lab.spawn(opponent, side as EntrySide);
    canvas.focus();
  });
}

// The moves. Each direction shows the move it gives, and a click on it opens the choice.

const picker = requiredElement('#picker', HTMLDialogElement);
const pickerTitle = requiredElement('#picker-title', HTMLElement);
const choices = requiredElement('#choices', HTMLDivElement);
const likeStage = requiredElement('#like-stage', HTMLSelectElement);
const bound: Record<Direction, Move | undefined> = { ...settings.attacks };
const slots = new Map<Direction, Tile>();
const DIRECTIONS: Readonly<Record<Direction, string>> = {
  up: 'Up',
  forward: 'Forward',
  back: 'Back',
  upForward: 'Up + forward',
};
let picking: Direction = 'up';

function filmOf(move: MoveName): Film {
  return { load: exchangeOf(move, VICTIM), shot: () => FIGHT };
}

function labelled(card: Tile, text: string): void {
  const label = card.button.querySelector('.name');

  if (label) {
    label.textContent = text;
  }
}

/** The stage whose moves these are, if it is one. */
function showStage(): void {
  const same = stops.find(({ attacks }) =>
    (Object.keys(bound) as Direction[]).every(
      (direction) => attacks[direction] === bound[direction],
    ),
  );

  likeStage.value = same ? String(same.stage) : '';
}

function bind(direction: Direction, move: Move | undefined): void {
  const slot = slots.get(direction);

  lab.bind(direction, move);
  bound[direction] = move;
  slot?.show(move && filmOf(move));

  if (slot) {
    labelled(slot, move ?? NO_MOVE);
  }

  showStage();
}

const moveCards = new Map(
  (Object.keys(moves) as Move[]).map((move) => {
    const card = tile(move, filmOf(move));
    const where = document.createElement('small');
    const stages = stagesWith(move);

    where.textContent =
      stages.length === stops.length
        ? 'Every stage'
        : `Stage${stages.length === 1 ? '' : 's'} ${stages.join(', ')}`;
    card.button.append(where);

    return [move, card] as const;
  }),
);
const none = requiredElement('#no-move', HTMLButtonElement);

function pick(move: Move | undefined): void {
  bind(picking, move);
  picker.close();
}

for (const [move, { button }] of moveCards) {
  choices.append(button);
  button.addEventListener('click', () => {
    pick(move);
  });
}

none.addEventListener('click', () => {
  pick(undefined);
});
picker.addEventListener('close', backToTheRing);

for (const direction of Object.keys(DIRECTIONS) as Direction[]) {
  const place = requiredElement(`#slot-${direction}`, HTMLDivElement);
  const slot = tile(settings.attacks[direction], filmOf(settings.attacks[direction]));

  slot.button.id = direction;
  slot.button.setAttribute('aria-haspopup', 'dialog');
  place.append(slot.button);
  slots.set(direction, slot);
  slot.button.addEventListener('click', () => {
    picking = direction;
    pickerTitle.textContent = `${DIRECTIONS[direction]} + Enter`;
    // Every street has a move on the other three.
    none.hidden = direction !== 'upForward';
    picker.showModal();

    for (const [move, card] of moveCards) {
      card.select(move === bound[direction]);
    }
  });
}

const grab = tile(LOW_GRAB, filmOf(LOW_GRAB));

grab.button.id = 'down';
requiredElement('#slot-down', HTMLDivElement).append(grab.button);

for (const { stage, name } of stops) {
  likeStage.add(new Option(`Stage ${String(stage)}, ${name}`, String(stage)));
}

likeStage.addEventListener('change', () => {
  const stop = stops.find(({ stage }) => String(stage) === likeStage.value);

  if (stop) {
    for (const direction of Object.keys(DIRECTIONS) as Direction[]) {
      bind(direction, stop.attacks[direction]);
    }

    feedback.textContent = `Your moves are those of ${stop.name}.`;
  }

  backToTheRing();
});
showStage();

// The game, and the rooms beside the ring.

const page = browserGame({
  streets: [lab.street],
  async play(game) {
    active = game;
    end.disabled = false;
    choose(opponent);
    feedback.textContent = 'Pick a volunteer. The chicken is off duty.';

    try {
      game.startSoundTimer();
      game.hud.reset();
      game.startSession(game.newGame());
      await game.stagePlay.playStages();
    } finally {
      lab.reset();
      page.renderer.render(lab.street.panorama);
      active = undefined;
      end.disabled = true;
      choose(opponent);
      feedback.textContent = '';
    }
  },
});
const endless = requiredElement('#endless', HTMLInputElement);
const room = filmRoom();
const openFilm = requiredElement('#open-film', HTMLButtonElement);
const openStreets = requiredElement('#open-streets', HTMLButtonElement);
const streets = requiredElement('#streets', HTMLDialogElement);
const streetList = requiredElement('#street-list', HTMLDivElement);

/** A run waits at the pause menu while the tester looks at something else. */
function stepAway(): void {
  if (active) {
    page.pause();
  }
}

end.addEventListener('click', () => active?.stop());
endless.addEventListener('change', () => {
  page.setGodMode(endless.checked);
  backToTheRing();
});
requiredElement('#film-room', HTMLDialogElement).addEventListener('close', backToTheRing);
streets.addEventListener('close', backToTheRing);
openFilm.addEventListener('click', () => {
  stepAway();
  room.open(opponent);
});

const views = stops.map(({ stage, name, place, panorama, attacks }) => {
  const link = document.createElement('a');
  const view = document.createElement('canvas');
  const title = document.createElement('strong');
  const about = document.createElement('small');

  // The game's page reads this address: god mode, with the menu on this stage.
  link.href = `../index.html#god-${String(stage)}`;
  link.dataset.game = '';
  link.className = 'stop';
  view.setAttribute('aria-hidden', 'true');
  title.textContent = `${String(stage)}. ${name}`;
  about.textContent = `${place}. ${attacks.up ?? NO_MOVE}, ${(attacks.forward ?? NO_MOVE).toLowerCase()}`;
  link.append(view, title, about);
  streetList.append(link);

  return () => paintView(view, panorama, VIEW_FROM);
});

openStreets.addEventListener('click', () => {
  stepAway();
  streets.showModal();

  for (const draw of views) {
    draw();
  }
});

window.addEventListener('resize', () => {
  for (const { repaint } of [...cards.values(), ...slots.values(), grab]) {
    repaint();
  }
});

soundCheck();
openFilm.disabled = false;
openStreets.disabled = false;
choose(FIRST_OPPONENT);
page.setGodMode(endless.checked);
page.renderer.render(lab.street.panorama);
void page.initialize();
