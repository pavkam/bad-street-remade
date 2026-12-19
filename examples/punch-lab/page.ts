import { browserGame } from 'badstr/browser-game.js';
import { requiredElement } from 'badstr/utils.js';
import type { EntrySide } from 'badstr/units/entry.js';
import type { Game } from 'badstr/game/index.js';
import { moves, opponents, settings } from './settings.js';
import { punchLab } from './street.js';

const canvas = requiredElement('#game', HTMLCanvasElement);
const opponent = requiredElement('#opponent', HTMLSelectElement);
const entrance = requiredElement('#entrance', HTMLSelectElement);
const spawn = requiredElement('#spawn', HTMLButtonElement);
const end = requiredElement('#end', HTMLButtonElement);
const feedback = requiredElement('#feedback', HTMLElement);
const lab = punchLab((message) => {
  feedback.textContent = message;
});
let active: Game | undefined;

for (const name of Object.keys(opponents)) {
  opponent.add(new Option(name));
}

function showEntrances(): void {
  const unit = opponents[opponent.value];

  if (!unit) {
    throw new RangeError('Choose an opponent');
  }

  entrance.replaceChildren(...Object.keys(unit.entries).map((side) => new Option(side)));
  entrance.disabled = entrance.length === 1;
}

showEntrances();
opponent.addEventListener('change', showEntrances);
spawn.addEventListener('click', () => {
  lab.spawn(opponent.value, entrance.value as EntrySide);
  canvas.focus();
});
end.addEventListener('click', () => active?.stop());
canvas.addEventListener('blur', () => active?.keyboard.releaseAll());

for (const direction of Object.keys(settings.attacks) as (keyof typeof settings.attacks)[]) {
  const select = requiredElement(`#${direction}`, HTMLSelectElement);

  for (const name of Object.keys(moves)) {
    select.add(new Option(name));
  }

  select.value = settings.attacks[direction];
  select.addEventListener('change', () => {
    lab.bind(direction, select.value as keyof typeof moves);

    if (active) {
      canvas.focus();
    }
  });
}

const page = browserGame({
  streets: [lab.street],
  async play(game) {
    active = game;
    end.disabled = false;
    spawn.disabled = false;
    feedback.textContent = 'Pick a volunteer. The chicken is off duty.';

    try {
      game.startSoundTimer();
      game.hud.reset();
      game.startSession(game.newGame(1));
      await game.stagePlay.playStages();
    } finally {
      lab.reset();
      page.renderer.render(lab.street.panorama);
      active = undefined;
      end.disabled = true;
      spawn.disabled = true;
      feedback.textContent = '';
    }
  },
});

page.renderer.render(lab.street.panorama);
void page.initialize();
