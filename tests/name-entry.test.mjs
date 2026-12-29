import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { testHost } from '../dist/testing/test-host.js';
import { STEP_MS } from '../dist/timing.js';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';
import { runSession } from './adapters/street-game-fixture.mjs';

test('initials entered on the last life stay in the rankings while the next game starts anew', async () => {
  let entries = 0;
  let previous;
  const initials = [...'ONE', 'Enter'];

  await runSession((name, game) => {
    const { session, highScores, keyboard } = game;

    if (name === 'menu.ready') {
      keyboard.press('Enter');
    }

    if (name === 'stage.enter') {
      entries++;

      if (entries === 2) {
        assert.equal(session.active.score, 0);
        assert.equal(session.active.lives, 5);
        assert.deepEqual(highScores.rows, [...previous.slice(0, 9), { name: 'ONE', score: 2025 }]);

        return true;
      }

      previous = highScores.rows;
      session.active.score = 2025;
      session.active.lives = 1;
      game.playfield.units.player.health = 0;
    }

    if (name === 'high-score.key') {
      const key = initials.shift();
      const code = key === 'Enter' ? key : `Key${key}`;

      keyboard.press(code, key);
      keyboard.release(code);
    }
  });
});

/** The name a top score gets when `type` works the keys on each turn of the entry. */
async function nameAfter(type, keys) {
  let turn = 0;
  const host = testHost({
    onBoundary(name, game) {
      if (name === 'high-score.key') {
        type(++turn, game.keyboard);
      }
    },
  });
  const game = createGame({ ...STAND_IN_DISPLAY, ...host });

  if (keys) {
    game.keyboard.keys = keys;
  }

  game.startSession(game.newGame());
  await game.highScores.show(500_000);

  return { name: game.highScores.leader.name, turn, purpose: game.keyboard.purpose };
}

function tap(keyboard, code, key) {
  keyboard.press(code, key);
  keyboard.release(code);
}

test('fast typing loses no initial, whether the letters share a turn or follow turn by turn', async () => {
  const together = await nameAfter((turn, keyboard) => {
    if (turn === 1) {
      [...'ZOE'].forEach((letter) => tap(keyboard, `Key${letter}`, letter));
    } else {
      tap(keyboard, 'Enter', 'Enter');
    }
  });
  const inTurn = await nameAfter((turn, keyboard) => {
    const letter = 'ZOE'[turn - 1];

    tap(keyboard, letter ? `Key${letter}` : 'Enter', letter ?? 'Enter');
  });

  assert.equal(together.name, 'ZOE');
  assert.equal(inTurn.name, 'ZOE');
});

test('attacks still thrown when the last life goes do not sign the table', async () => {
  const mashed = 20;
  const letters = [...'ZOE'];
  const { name } = await nameAfter((turn, keyboard) => {
    if (turn <= mashed) {
      // Down one turn, up the next, as in a fight.
      keyboard[turn % 2 ? 'press' : 'release']('Enter', 'Enter');
    } else {
      const letter = letters.shift();

      tap(keyboard, letter ? `Key${letter}` : 'Enter', letter ?? 'Enter');
    }
  });

  assert.equal(name, 'ZOE');
});

test('Enter after a moment of peace still declines to give a name', async () => {
  const peace = Math.ceil(500 / STEP_MS) + 1;
  const { name, turn } = await nameAfter((now, keyboard) => {
    if (now === peace) {
      tap(keyboard, 'Enter', 'Enter');
    }
  });

  assert.equal(name, '?  ');
  assert.equal(turn, peace);
});

test('the keys of the fight sign the table as letters, but not while the fight still echoes', async () => {
  const keys = {
    up: ['KeyI'],
    down: ['KeyA'],
    left: ['KeyJ'],
    right: ['KeyL'],
    attack: ['KeyM'],
  };
  const echo = 20;
  const quiet = 40;
  const { name, purpose } = await nameAfter((turn, keyboard) => {
    if (turn <= echo) {
      keyboard[turn % 2 ? 'press' : 'release']('KeyM', 'm');
    } else if (turn > quiet) {
      // M is the attack here. It must neither be lost nor save the name after one letter.
      const letter = 'MAX'[turn - quiet - 1];

      tap(keyboard, letter ? `Key${letter}` : 'Enter', letter ?? 'Enter');
    }
  }, keys);

  assert.equal(name, 'MAX');
  assert.equal(purpose, 'play', 'the letters are keys of the fight again');
});
