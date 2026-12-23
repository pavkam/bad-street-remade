// However quickly the granny swings her purse, each drawing of it stays on screen for a whole turn.
// A swing held for one turn that showed two drawings, each for half of it, would make the purse flash.
import assert from 'node:assert/strict';
import test from 'node:test';
import { STEP_MS } from '../dist/timing.js';
import { Facing } from '../dist/units/facing.js';
import { liveFight } from './adapters/live-fight.mjs';

// The fight draws one picture a turn itself; the refreshes between two turns make up the rest.
const REFRESHES = 7;
const PICTURES_PER_TURN = REFRESHES + 1;
// Where she stands, and the purse over her head.
const AROUND_HER = { left: 150, top: 100, right: 260, bottom: 195 };

/** How many pictures in a row show each drawing of her while she swings on the spot. */
async function swings(move) {
  const fight = await liveFight({
    streetIndex: 0,
    playerX: 40,
    facing: Facing.Right,
    cast: [{ preset: 'granny-from-right', x: 200, facing: Facing.Left, move }],
  });
  const { game } = fight;
  const [granny] = fight.others;
  const wait = game.clock.waitUntil.bind(game.clock);
  const draw = game.drawFrame.bind(game);
  const pictures = [];

  game.clock.waitUntil = (deadline, refresh) => {
    for (let count = 0; refresh && count < REFRESHES; count++) {
      refresh(deadline - STEP_MS * (1 - count / REFRESHES));
    }

    return wait(deadline);
  };

  game.drawFrame = (...given) => {
    const surface = draw(...given);
    const { width, height } = surface;
    const bytes = surface.rgbaBytes();
    const column = (x) => Math.round((x * width) / 320);
    const row = (y) => Math.round((y * height) / 200);
    let seen = 0;

    for (let y = row(AROUND_HER.top); y < row(AROUND_HER.bottom); y++) {
      for (let x = column(AROUND_HER.left); x < column(AROUND_HER.right); x++) {
        const at = (y * width + x) * 4;

        seen = (seen * 31 + bytes[at] + bytes[at + 2] * 7) >>> 0;
      }
    }

    pictures.push({ seen, swinging: granny.sprite?.()?.image.includes('purse-swing') ?? false });

    return surface;
  };

  const runs = [];

  for (let turn = 0; turn < 40; turn++) {
    await fight.turn([]);
  }

  for (const { seen, swinging } of pictures) {
    const last = runs.at(-1);

    if (last?.seen === seen) {
      last.pictures++;
    } else {
      runs.push({ seen, swinging, pictures: 1 });
    }
  }

  // The first and last may be cut short by what she does before and after.
  const first = runs.findIndex(({ swinging }) => swinging);
  const after = runs.findIndex(({ swinging }, n) => n > first && !swinging);

  return runs.slice(first + 1, after - 1).map((run) => run.pictures);
}

test('winding up to throw, she shows each drawing of the purse for a whole turn', async () => {
  const shown = await swings(function* (granny) {
    yield* granny.turn();

    for (;;) {
      yield* granny.walk();
    }
  });

  assert.ok(shown.length >= 12, `${shown.length} drawings`);
  assert.deepEqual(
    shown.filter((count) => count !== PICTURES_PER_TURN),
    [],
    'one pace from her first swing to her last',
  );
});

test('showing the purse off, she speeds up to a drawing a turn and no faster', async () => {
  const shown = await swings(function* (granny) {
    granny.changeSize = () => false;
    yield* granny.showOff();

    for (;;) {
      yield* granny.walk();
    }
  });
  const quickest = shown.indexOf(PICTURES_PER_TURN);

  assert.ok(shown[0] >= 2 * PICTURES_PER_TURN - 1, 'she starts slowly');
  assert.ok(quickest > 0, 'and reaches a drawing a turn');
  assert.ok(
    shown.every((count) => count >= PICTURES_PER_TURN),
    `no drawing flashes by: ${shown.join(' ')}`,
  );
});
