import assert from 'node:assert/strict';
import test from 'node:test';
import { menu, REPOSITORY } from '../dist/lobby/menu.js';
import { runSession } from './adapters/street-game-fixture.mjs';
import { menuChoices, screenLines } from './adapters/recording-surface.mjs';

for (const paused of [false, true]) {
  const title = paused ? 'pause' : 'title';
  const base = { street: 2, sound: false, music: true, paused };

  test(`the ${title} menu maps the displayed rows to keyboard actions`, () => {
    const actions = [
      ...(paused ? ['resume'] : ['start', 'stage']),
      'sound',
      'music',
      'controls',
      'scores',
      ...(paused ? ['leave'] : ['credits', 'quit']),
    ];

    for (const [selected, action] of actions.entries()) {
      const card = menu({ ...base, page: 'main', selected });

      assert.deepEqual(card.actions, actions);

      for (const key of ['\r', 'Numpad5', 'ControlLeft', 'ControlRight']) {
        assert.equal(card.actionFor(key), action);
      }

      for (const key of ['ArrowLeft', 'ArrowRight']) {
        const adjustable = ['stage', 'sound', 'music'].includes(action);

        assert.equal(card.actionFor(key), adjustable ? action : undefined);
      }

      assert.ok(card.lines.some(({ text }) => text === 'MUTED'));
      assert.equal(card.actionFor('A'), undefined);
      assert.equal(card.actionFor('3'), paused ? undefined : 'start');
    }
  });

  test(`the ${title} menu defaults to cancel and ignores start shortcuts on secondary pages`, () => {
    for (const page of ['scores', 'controls', 'credits', 'confirm']) {
      const card = menu({ ...base, page, selected: 0 });

      assert.equal(card.actionFor('\r'), 'back');
      assert.equal(card.actionFor('3'), undefined);
      assert.equal(card.actions.includes('confirm'), page === 'confirm');
    }
  });
}

test('cycling the starting street wraps in both directions', async () => {
  const steps = [
    [1, 'ArrowDown'],
    [1, 'ArrowRight'],
    [2, 'ArrowRight'],
    [3, 'ArrowRight'],
    [1, 'ArrowLeft'],
    [3, '3'],
  ];

  await runSession((name, game) => {
    if (name === 'menu.ready') {
      const [street, key] = steps.shift();

      assert.deepEqual(menuChoices(game), { street, furthest: 3 });
      game.keyboard.press(key.length === 1 ? `Digit${key}` : key, key);
    }

    if (name === 'stage.enter') {
      assert.equal(steps.length, 0);
      assert.equal(game.session.active.streetIndex, 2);

      return true;
    }
  });
});

test('holding attack to leave a demo returns to the selected menu and requires a fresh press', async () => {
  let choices = 0;
  let demo = false;

  await runSession((name, game) => {
    if (name === 'menu.ready' && ++choices <= 2) {
      game.keyboard.press(choices === 1 ? 'ArrowDown' : 'ArrowRight');
    }

    if (name === 'stage.enter' && game.session.isDemo) {
      demo = true;
      game.keyboard.press('Enter');
    }

    if (demo && name === 'menu.ready') {
      assert.equal(game.keyboard.heldButtons().size, 0);
      assert.equal(game.keyboard.pendingCount, 0);
      assert.deepEqual(menuChoices(game), { street: 2, furthest: 3 });
    }

    if (demo && name === 'frame.after' && !game.inPlay && choices > 3) {
      game.keyboard.press('Enter');
    }

    if (name === 'stage.enter' && !game.session.isDemo) {
      assert.equal(demo, true);
      assert.equal(game.session.active.streetIndex, 1);
      assert.equal(game.keyboard.heldButtons().size, 0);

      return true;
    }
  });
});

test('only the title menu shows the keys and lets its cat lead to the source', () => {
  const choices = { street: 1, sound: true, music: true, selected: 0 };
  const front = menu({ ...choices, paused: false, page: 'main' });
  const texts = front.lines.map(({ text }) => text);

  for (const text of ['ARROWS', 'MOVE', 'ENT/CTRL', 'OK/HIT', 'ESC', 'MENU/BACK']) {
    assert.ok(texts.includes(text), text);
  }

  assert.equal(REPOSITORY, 'https://github.com/pavkam/bad-street-remade');
  // The cat stands in the lower right corner. The choices and the rest of the picture lead nowhere.
  assert.equal(front.link(94, 92), REPOSITORY);
  // So does the sign it holds up, which says GITHUB.
  assert.equal(front.link(94, 78), REPOSITORY);
  assert.ok(texts.includes('GITHUB'));
  assert.equal(front.link(20, 20), undefined);
  assert.equal(front.link(80, 92), undefined);
  assert.equal(front.link(94, 74), undefined);
  assert.equal(front.hit(94, 92), undefined, 'the cat is not a choice');

  for (const other of [
    menu({ ...choices, paused: true, page: 'main' }),
    menu({ ...choices, paused: false, page: 'controls' }),
    menu({ ...choices, paused: false, page: 'credits' }),
    menu({ ...choices, paused: false, page: 'confirm' }),
  ]) {
    assert.equal(other.link(94, 92), undefined);
    assert.ok(other.lines.every(({ text }) => text !== 'ARROWS' && text !== 'GITHUB'));
  }
});

test('the credits page names the makers of this game, and no machine among its authors', () => {
  const { lines, actions } = menu({
    street: 1,
    sound: true,
    music: true,
    paused: false,
    page: 'credits',
    selected: 0,
  });
  const texts = lines.map(({ text }) => text);

  assert.deepEqual(actions, ['back']);
  assert.equal(texts[texts.indexOf('BROWSER REMAKE') + 1], 'ALEXANDRU CIOBANU');
  assert.equal(texts[texts.indexOf('ORIGINAL PUBLISHER') + 1], 'MINDSCAPE');
  assert.ok(texts.every((text) => !text.includes('CODEX')));

  // Every line stays inside the column beside the picture.
  for (const { text, width } of lines) {
    assert.ok((width ?? text.length * 2.5) <= 40, text);
  }
});

test("Credits shows the authors of the original on the game's sign, then this game's, and returns to its row", async () => {
  const cards = [];
  let menus = 0;
  let left = false;

  await runSession((name, game) => {
    if (name === 'menu.ready' && ++menus <= 2) {
      // Up from Start Game wraps to Quit. Credits is the row above it.
      game.keyboard.press('ArrowUp', 'ArrowUp');
      game.keyboard.release('ArrowUp');
    } else if (name === 'menu.ready' && menus === 3) {
      const { showImage } = game;

      game.showImage = (image, milliseconds, lines) => {
        cards.push({ image, milliseconds, texts: lines.map(({ text }) => text) });

        return showImage(image, milliseconds, lines);
      };

      game.keyboard.press('Enter', '\r');
      game.keyboard.release('Enter');
    } else if (name === 'menu.ready') {
      const lines = screenLines(game);
      const cursor = lines.find(({ text }) => text === '>');

      assert.equal(left, true);
      assert.equal(cursor.top, lines.find(({ text }) => text === 'CREDITS').top);

      return true;
    }

    const texts = screenLines(game).map(({ text }) => text);

    if (name === 'frame.after' && !left && texts.includes('ALEXANDRU CIOBANU')) {
      assert.equal(cards.length, 1);
      assert.equal(cards[0].image, game.assets.title);
      assert.equal(cards[0].milliseconds, 6000);

      for (const author of ['ANDREW DAVIE', 'DAVID PENTECOST', 'RUSSEL COMTE']) {
        assert.ok(cards[0].texts.includes(author), author);
        assert.ok(
          !texts.includes(author),
          'the first screen and this page leave the original authors to their card',
        );
      }

      left = true;
      game.keyboard.press('Escape', 'Escape');
      game.keyboard.release('Escape');
    }

    return false;
  });
});

test('the first screen is the menu, without the authors of the original', async () => {
  await runSession((name, game) => {
    if (name === 'menu.ready') {
      const texts = screenLines(game).map(({ text }) => text);

      assert.ok(texts.includes('START GAME'));
      assert.ok(texts.every((text) => !/DAVIE|PENTECOST|COMTE|BEAM/.test(text)));

      return true;
    }

    return false;
  });
});
