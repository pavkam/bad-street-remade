import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { menu } from '../dist/lobby/menu.js';
import { LONG_STREETS } from '../dist/streets/long-streets.js';
import { testHost } from '../dist/testing/test-host.js';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';
import { drawnBy, screenLines, watchCards } from './adapters/recording-surface.mjs';

function tap(game, code) {
  game.keyboard.press(code);
  game.keyboard.release(code);
}

const texts = (game) => screenLines(game).map(({ text }) => text);
const panel = (game) =>
  drawnBy(game.hud)
    .filter(({ kind }) => kind === 'text')
    .map(({ text }) => text);

/** Runs the page's streets and hands every boundary to the test. */
async function run(onBoundary) {
  const host = testHost({ onBoundary: (name) => onBoundary(name, game), presentationBudget: 9000 });

  const game = watchCards(createGame({ ...STAND_IN_DISPLAY, ...host, streets: LONG_STREETS }));

  await game.run();

  return game;
}

test('in god mode a lost life costs nothing and the street starts again from its restart point', async () => {
  const deaths = 8;
  let entries = 0;

  const game = await run((name, current) => {
    if (name === 'menu.ready') {
      current.setGodMode(true);
      current.keyboard.press('Digit3', '3');
    }

    if (name === 'stage.enter') {
      assert.equal(current.session.active.lives, 5, `after ${entries} deaths`);
      assert.equal(current.session.active.checkpoint, entries === 0 ? 0 : 1);
      assert.ok(current.inPlay);

      if (entries++ === deaths) {
        current.stop();
      }
    }

    if (name === 'stage.frame.after') {
      assert.ok(panel(current).includes('GOD MODE'));
      // More deaths than any player has lives.
      current.session.active.checkpoint = 1;
      current.playfield.units.player.health = 0;
    }
  });

  assert.equal(entries, deaths + 1);
  assert.equal(game.inPlay, false);
});

test('the menu offers every street in god mode and takes them back when it is switched off', async () => {
  let shows = 0;

  await run((name, game) => {
    if (name !== 'frame.after') {
      return;
    }

    switch (++shows) {
      case 1:
        assert.ok(texts(game).includes('MAIN MENU'));
        assert.equal(game.lobby.furthestStage, 2);
        // The menu that is up draws itself again.
        game.setGodMode(true, 14);
        break;
      case 4:
        assert.ok(texts(game).includes('GOD MODE'));
        assert.ok(texts(game).includes('STAGE 14'));
        assert.equal(game.lobby.furthestStage, 13);
        tap(game, 'ArrowDown');
        tap(game, 'ArrowRight');
        break;
      case 7:
        assert.ok(texts(game).includes('STAGE 1'), 'the choices go round');
        tap(game, 'ArrowLeft');
        break;
      case 10:
        assert.ok(texts(game).includes('STAGE 14'));
        game.setGodMode(false);
        break;
      case 13:
        assert.ok(texts(game).includes('MAIN MENU'));
        assert.ok(texts(game).includes('STAGE 3'), 'the last street that was offered before');
        assert.equal(game.lobby.furthestStage, 2);
        game.stop();
        break;
    }
  });

  assert.equal(shows, 13);
});

test('a street chosen in god mode is the one that starts, whatever has been reached', async () => {
  let started;

  await run((name, game) => {
    if (name === 'menu.ready' && started === undefined) {
      game.setGodMode(true, 9);
      started = false;
    } else if (name === 'menu.ready') {
      game.keyboard.press('Digit3', '3');
    }

    if (name === 'stage.enter') {
      started = game.session.active;
      game.stop();
    }
  });

  // The ninth stop of the route is Street Seven.
  assert.equal(started.stageNumber, 9);
  assert.equal(started.streetIndex, 6);
});

test('god mode is off by default, can be switched off in play, and then lives count again', async () => {
  let turns = 0;
  let lives;

  await run((name, game) => {
    if (name === 'menu.ready') {
      assert.equal(game.godMode, false);
      assert.equal(game.inPlay, false);
      game.keyboard.press('Digit3', '3');
    }

    if (name === 'stage.enter' && turns > 0) {
      lives = game.session.active.lives;
      game.stop();
    }

    if (name === 'stage.frame.after') {
      turns++;

      if (turns === 1) {
        assert.ok(!panel(game).includes('GOD MODE'));
        game.setGodMode(true);
      } else if (turns === 3) {
        assert.ok(panel(game).includes('GOD MODE'));
        game.setGodMode(false);
      } else if (turns === 5) {
        assert.ok(!panel(game).includes('GOD MODE'));
        game.playfield.units.player.health = 0;
      }
    }
  });

  assert.equal(lives, 4);
});

test('god mode checks what it is given, and a stage past the last is the last', () => {
  const game = createGame({ streets: LONG_STREETS });

  assert.throws(() => game.setGodMode('yes'), TypeError);
  assert.throws(() => game.setGodMode(true, 0), RangeError);
  assert.equal(game.godMode, false);
  assert.doesNotThrow(() => game.setGodMode(true, 99));
  assert.throws(
    () =>
      menu({
        street: 1,
        sound: true,
        music: true,
        paused: false,
        godMode: 1,
        page: 'main',
        selected: 0,
      }),
    TypeError,
  );
});
