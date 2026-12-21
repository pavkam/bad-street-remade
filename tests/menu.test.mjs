import assert from 'node:assert/strict';
import test from 'node:test';
import { menu } from '../dist/lobby/menu.js';
import { runSession } from './adapters/street-game-fixture.mjs';
import { menuChoices } from './adapters/recording-surface.mjs';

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
      paused ? 'leave' : 'quit',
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
    for (const page of ['scores', 'controls', 'confirm']) {
      const card = menu({ ...base, page, selected: 0 });

      assert.equal(card.actionFor('\r'), 'back');
      assert.equal(card.actionFor('3'), undefined);
      assert.equal(card.actions.includes('confirm'), page === 'confirm');
    }
  });
}

test('cycling the starting street wraps in both directions', async () => {
  const steps = [
    [1, '1'],
    [2, '1'],
    [3, '1'],
    [1, 'ArrowDown'],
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
    if (name === 'menu.ready' && ++choices === 1) {
      game.keyboard.press('Digit1', '1');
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

    if (demo && name === 'frame.after' && game.session.isDemo && choices > 2) {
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
