import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { browserKeys } from '../dist/lobby/browser-keys.js';
import { buttonName, directionsName, keyName } from '../dist/lobby/key-names.js';
import { keyPicture } from '../dist/lobby/key-picture.js';
import { KEY_SETS, playable, withKey } from '../dist/lobby/key-sets.js';
import { menu } from '../dist/lobby/menu.js';
import { testHost } from '../dist/testing/test-host.js';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';
import { RecordingSurface, screenLines, watchCards } from './adapters/recording-surface.mjs';

const setOf = (id) => KEY_SETS.find((set) => set.id === id);
const CONTROLS = { street: 1, sound: true, music: true, paused: false, page: 'controls' };
const LINE_CELLS = 16;

/** Keys kept in memory, as a browser keeps them between visits. */
function memory(saved) {
  return {
    saved,
    read() {
      return this.saved;
    },
    write(next) {
      this.saved = structuredClone(next);
    },
  };
}

/** Walk through the menu: each step says what a line must read, then which key to press. */
async function walk(steps, keyStore) {
  const left = [...steps];
  const host = testHost({
    onBoundary(name, current) {
      if (name !== 'frame.after') {
        return;
      }

      const step = left.shift();

      if (!step) {
        current.stop();

        return;
      }

      const [expected, code, key] = step;
      const texts = screenLines(current).map(({ text }) => text);

      assert.ok(texts.includes(expected), `${expected} in ${texts.join(' | ')}`);

      if (code) {
        current.keyboard.press(code, key);
        current.keyboard.release(code);
      }
    },
  });
  const game = watchCards(createGame({ ...STAND_IN_DISPLAY, ...host, keyStore }));

  await game.run();
  assert.equal(left.length, 0);

  return game;
}

/** From the first row of the main menu to the Controls page. */
const TO_CONTROLS = [
  ...Array.from({ length: 4 }, () => ['MAIN MENU', 'ArrowDown']),
  ['MAIN MENU', 'Enter'],
];

test('the game offers the arrows, the number pad, two crosses and two sets with the attack below', () => {
  assert.deepEqual(
    KEY_SETS.map(({ name, keys, cross = false }) => [
      name,
      directionsName(keys),
      buttonName(keys.attack),
      cross,
    ]),
    [
      ['ARROWS', 'ARROWS', 'ENT/CTRL', false],
      ['NUMPAD', 'NUMPAD', 'NUM 5', true],
      ['IJKLM', 'IJML', 'K', true],
      ['WASDX', 'WAXD', 'S', true],
      ['IJKL+CTRL', 'IJKL', 'CTRL', false],
      ['WASD+SPACE', 'WASD', 'SPACE', false],
    ],
  );
  assert.ok(KEY_SETS.every(({ keys }) => playable(keys)));
});

test('a key that has a button changes places with the one it replaces', () => {
  const { keys } = setOf('wasd-space');

  assert.deepEqual(withKey(keys, 'up', 'KeyI'), { ...keys, up: ['KeyI'] });
  assert.deepEqual(withKey(keys, 'up', 'KeyS'), { ...keys, up: ['KeyS'], down: ['KeyW'] });
  assert.deepEqual(withKey(keys, 'attack', 'ShiftRight'), {
    ...keys,
    attack: ['ShiftLeft', 'ShiftRight'],
  });
});

test('no key can leave the player stuck or close the tab', () => {
  const { keys } = setOf('wasd-space');

  for (const code of ['Escape', 'Tab', 'Backspace', 'F5', 'AltLeft', 'MetaLeft', 'CapsLock', '']) {
    assert.equal(withKey(keys, 'attack', code), 'unusable', code);
  }

  // Enter answers the menus, and a blow with Ctrl held for a direction would be a browser's shortcut.
  assert.equal(withKey(keys, 'up', 'Enter'), 'attack-only');
  assert.equal(withKey(keys, 'left', 'ControlRight'), 'attack-only');
  assert.equal(withKey(setOf('arrows').keys, 'attack', 'ArrowUp'), 'taken');
  assert.equal(withKey(setOf('ijkl-ctrl').keys, 'attack', 'KeyI'), 'taken');
  // Ctrl and W together close a tab.
  assert.equal(withKey(keys, 'attack', 'ControlLeft'), 'browser');
  assert.equal(withKey(setOf('ijkl-ctrl').keys, 'up', 'KeyT'), 'browser');
});

test('left and right turn through the sets, which are used and kept at once', async () => {
  const store = memory();
  const game = await walk(
    [
      ...TO_CONTROLS,
      ['ARROWS', 'ArrowRight'],
      ['NUMPAD', 'ArrowLeft'],
      ['ARROWS', 'ArrowLeft'],
      ['WASD+SPACE', 'KeyD', 'd'],
      // D is Right now, and the last set is followed by the first.
      ['ARROWS', 'ArrowLeft'],
      ['WASD+SPACE', 'Escape'],
      ['WASD'],
    ],
    store,
  );

  assert.deepEqual(game.keyboard.keys, setOf('wasd-space').keys);
  assert.equal(store.saved.choice, 'wasd-space');

  // The next game opens with them, and its first page says so.
  await walk([['WASD'], ['SPACE']], store);
});

test('a player picks a key of their own, after one that cannot be, and keeps it beside the sets', async () => {
  const store = memory({ choice: 'wasd-space' });
  const game = await walk(
    [
      ...TO_CONTROLS,
      ['WASD+SPACE', 'KeyS', 's'],
      ['JUMP', 'Space', ' '],
      ['TO JUMP', 'F5'],
      ['NOT THAT ONE.', 'Numpad8', '8'],
      ['NUM 8', 'ArrowUp'],
      ['MY KEYS', 'ArrowRight'],
      ['ARROWS', 'ArrowLeft'],
      ['MY KEYS', 'ArrowUp'],
      ['BACK', 'Enter'],
      ['MAIN MENU'],
    ],
    store,
  );
  const own = { ...setOf('wasd-space').keys, up: ['Numpad8'] };

  assert.deepEqual(game.keyboard.keys, own);
  assert.equal(game.keyboard.purpose, 'play');
  assert.deepEqual(store.saved, { choice: 'own', own, cross: false });
});

test('a cross stays a cross when one of its keys changes, also in the next game', async () => {
  const store = memory({ choice: 'numpad' });

  await walk(
    [
      ...TO_CONTROLS,
      ['NUMPAD', 'ArrowDown'],
      ['JUMP', 'Enter'],
      ['TO JUMP', 'KeyT', 't'],
      ['MY KEYS'],
    ],
    store,
  );
  assert.equal(store.saved.cross, true);

  let page;
  const show = (lines) => {
    page = lines;
  };

  const host = testHost({
    onBoundary(name, game) {
      if (name === 'frame.after') {
        const step = steps.shift();

        if (step) {
          game.keyboard.press(step);
          game.keyboard.release(step);
        } else {
          game.stop();
        }
      }
    },
  });
  const steps = TO_CONTROLS.map(([, key]) => key);
  const game = createGame({ ...STAND_IN_DISPLAY, ...host, keyStore: store });
  const { showCard } = game;

  game.showCard = (lines, paint) => {
    show(lines);
    showCard(lines, paint);
  };

  await game.run();

  const tooth = (text) => page.find((line) => line.text === text && line.x > 50);

  assert.equal(tooth('5').top, tooth('4').top, 'the attack is still between left and right');
  assert.ok(tooth('2').top > tooth('5').top);
  assert.ok(tooth('T').top < tooth('5').top);
});

test('Escape takes the question back and leaves the key', async () => {
  const store = memory();
  const game = await walk(
    [
      ...TO_CONTROLS,
      ['ARROWS', 'ArrowDown'],
      ['JUMP', 'Enter'],
      ['TO JUMP', 'Escape'],
      ['HOLD A DIRECTION', 'Escape'],
      ['MAIN MENU'],
    ],
    store,
  );

  assert.deepEqual(game.keyboard.keys, setOf('arrows').keys);
  assert.equal(store.saved, undefined);
});

test('a key pressed right after Enter is the new key', async () => {
  let turn = 0;
  const host = testHost({
    onBoundary(name, { keyboard, stop }) {
      if (name !== 'frame.after') {
        return;
      }

      if (++turn > 3) {
        stop();
      } else if (turn === 1) {
        // All of it within one turn, before the page can ask.
        for (const code of [...TO_CONTROLS.map(([, key]) => key), 'ArrowDown', 'Enter']) {
          keyboard.press(code);
          keyboard.release(code);
        }

        keyboard.press('KeyE', 'e');
        keyboard.release('KeyE');
      }
    },
  });
  const game = createGame({ ...STAND_IN_DISPLAY, ...host });

  await game.run();
  assert.deepEqual(game.keyboard.keys.up, ['KeyE']);
});

test('a tooth in the picture is the row of its key', () => {
  for (const { id, keys, cross } of KEY_SETS) {
    const { hit, actions } = menu({ ...CONTROLS, selected: 0, keys: setOf(id) });
    const at = (x, y) => actions[hit(x, y)?.row];

    assert.ok(keys);
    assert.equal(at(73, 38), 'up', id);
    assert.equal(at(61, 55), 'left', id);
    assert.equal(at(85, 55), 'right', id);
    assert.equal(at(73, 55), cross ? 'attack' : 'down', id);
    assert.equal(at(cross ? 73 : 62, 72), cross ? 'down' : 'attack', id);
    assert.equal(at(61, 38), undefined, 'beside the teeth is only the mouth');
  }

  const front = menu({ ...CONTROLS, page: 'main', selected: 0 });

  assert.equal(front.hit(73, 38), undefined);
});

test('the Controls page has its own backdrop, from either menu, and leaves the cat outside', () => {
  const pictures = { keys: 'mouth', menu: 'street', pause: 'break' };

  for (const paused of [false, true]) {
    const surface = new RecordingSurface();

    menu({ ...CONTROLS, paused, selected: 0 }).show({
      assets: pictures,
      showCard: (_, paint) => paint(surface),
    });

    const drawn = surface.drawn.flatMap(({ picture }) => picture ?? []);

    assert.equal(drawn[0], 'mouth');
    assert.ok(drawn.every(({ name }) => name !== 'menu-github'));
  }
});

test('the pointer picks a row while a key is asked for, but only with a click', async () => {
  const place = { sets: [20, 21], jump: [20, 29], back: [20, 69] };
  const seen = [];
  let turn = 0;
  const host = testHost({
    onBoundary(name, game) {
      if (name !== 'frame.after') {
        return;
      }

      const texts = screenLines(game).map(({ text }) => text);

      seen.push(texts.includes('PRESS A KEY') ? 'asks' : texts.includes('HIT') ? 'page' : 'menu');

      const steps = [
        () => game.lobby.point(20, 53, true),
        () => game.lobby.point(...place.jump, true),
        () => game.lobby.point(...place.back, false),
        () => game.lobby.point(...place.sets, true),
        () => game.lobby.point(...place.back, true),
        () => game.stop(),
      ];

      steps[turn++]();
    },
  });
  const game = watchCards(createGame({ ...STAND_IN_DISPLAY, ...host }));

  await game.run();
  assert.deepEqual(seen, ['menu', 'page', 'asks', 'asks', 'page', 'menu']);
  assert.deepEqual(game.keyboard.keys, setOf('numpad').keys);
});

test('every line of the Controls page fits its column, whatever the keys', () => {
  const longest = {
    id: 'own',
    name: 'MY KEYS',
    keys: {
      up: ['NumpadEnter'],
      down: ['NumpadAdd'],
      left: ['ShiftLeft', 'ShiftRight'],
      right: ['ArrowRight'],
      attack: ['Enter', 'ControlLeft', 'ControlRight'],
    },
  };

  for (const keys of [...KEY_SETS, longest]) {
    for (const [asking, refusal] of [
      [],
      ['left'],
      ['down', 'unusable'],
      ['up', 'browser'],
      ['up', 'taken'],
      ['up', 'attack-only'],
    ]) {
      const { lines } = menu({ ...CONTROLS, selected: 0, keys, asking, refusal });
      const column = lines.filter(({ x }) => x < 45);

      for (const top of new Set(column.map((line) => line.top))) {
        const row = column.filter((line) => line.top === top && line.text !== '>');
        const cells = row.reduce((sum, { text }) => sum + text.length, 0) + row.length - 1;

        assert.ok(cells <= LINE_CELLS, row.map(({ text }) => text).join(' '));
      }
    }
  }
});

test('the picture has a tooth for each key, gold for the attack and a gap for the one being changed', () => {
  function drawn(set, missing) {
    const surface = new RecordingSurface();

    keyPicture(set, missing).paint(surface);

    return surface.drawn.map(({ picture }) => picture.name);
  }

  assert.deepEqual(drawn(setOf('wasdx')), ['key', 'key', 'key', 'key', 'key-hit']);
  assert.deepEqual(drawn(setOf('wasd-space'), 'up'), [
    'key-gap',
    'key',
    'key',
    'key',
    'key-hit-wide',
  ]);
  assert.deepEqual(drawn(setOf('arrows')), [
    ...['up', 'left', 'left', 'down'].flatMap((way) => ['key', `key-${way}`]),
    'key-hit-half',
    'key-hit-half',
  ]);

  // The letters stand on the teeth, which stay inside the mouth.
  for (const set of KEY_SETS) {
    for (const { x, top, width, height } of keyPicture(set).lines) {
      assert.ok(x - width / 2 > 50 && x + width / 2 < 96, set.name);
      assert.ok(top > 28 && top + height < 92, set.name);
    }
  }
});

test('the browser gives back only keys that the player could have chosen', (t) => {
  const kept = new Map();
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => kept.get(key) ?? null,
      setItem: (key, value) => kept.set(key, value),
    },
  });
  t.after(() => {
    if (before) {
      Object.defineProperty(globalThis, 'localStorage', before);
    } else {
      delete globalThis.localStorage;
    }
  });

  assert.equal(browserKeys.read(), undefined);

  const { keys } = setOf('ijklm');

  browserKeys.write({ choice: 'own', own: keys, cross: true });
  assert.deepEqual(browserKeys.read(), { choice: 'own', own: keys, cross: true });
  const [key] = kept.keys();

  assert.match(key, /bad-street/);

  for (const text of ['not json', 'null', '7', '{}', '{"choice":3}']) {
    kept.set(key, text);
    assert.equal(browserKeys.read(), undefined, text);
  }

  for (const own of [
    null,
    { ...keys, up: 'KeyI' },
    { ...keys, up: [] },
    { ...keys, up: ['Escape'] },
    { ...keys, up: ['KeyK'] },
    { ...keys, up: ['Enter'] },
    { ...keys, up: ['ControlLeft'] },
    { ...keys, up: ['KeyI', 'KeyO'] },
    { ...keys, attack: ['KeyK', 'KeyO', 'KeyP'] },
    { ...keys, up: ['KeyW'], attack: ['ControlLeft'] },
    { up: ['KeyI'] },
  ]) {
    kept.set(key, JSON.stringify({ choice: 'own', own }));
    assert.deepEqual(browserKeys.read(), { choice: 'own', own: undefined, cross: false });
    // The game then plays with the arrows.
    const game = createGame({ ...testHost(), keyStore: browserKeys });

    assert.deepEqual(game.keyboard.keys, setOf('arrows').keys);
  }

  t.mock.method(console, 'warn', () => {});
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw new Error('storage is switched off');
    },
  });
  assert.equal(browserKeys.read(), undefined);
  browserKeys.write({ choice: 'arrows' });
  assert.equal(console.warn.mock.callCount(), 1);
});

test('names are short enough to print, and Granny asks for a click when S is a key of the fight', async () => {
  assert.equal(keyName('KeyQ'), 'Q');
  assert.equal(keyName('Escape'), undefined);

  for (const [choice, hint] of [
    ['arrows', 'PRESS S'],
    ['wasdx', 'CLICK ME'],
  ]) {
    const store = { read: () => [{ name: 'ABC', score: 50_000 }], write: () => undefined };
    const game = watchCards(
      createGame({
        ...STAND_IN_DISPLAY,
        ...testHost(),
        scoreStore: store,
        keyStore: memory({ choice }),
      }),
    );

    game.highScores.showTable();
    assert.ok(screenLines(game).some(({ text }) => text === hint));
  }
});
