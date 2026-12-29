import { expect, test } from 'playwright/test';
import { openGame, openStage, readFrame } from './page.mjs';

test.use({ viewport: { width: 900, height: 760 }, deviceScaleFactor: 1 });

const STORAGE_KEY = 'bad-street-remade.keys';
const TO_CONTROLS = ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'];

/** Press keys one after another, each long enough for the menu to answer. */
async function press(page, ...codes) {
  for (const code of codes) {
    await page.keyboard.press(code);
    await page.clock.runFor(150);
  }
}

const savedKeys = (page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)), STORAGE_KEY);

test('every set of keys and a key of one’s own look the same in the browser as in Node', async ({
  page,
}, info) => {
  const played = await openStage(page, { width: 640, height: 480 });

  async function step(...codes) {
    for (const code of codes) {
      await played.press(code);
      await page.clock.runFor(150);
    }
  }

  async function see(name) {
    await played.canvas.screenshot({ path: info.outputPath(`${name}.png`) });

    return played.see(name);
  }

  await page.clock.runFor(200);
  await step(...TO_CONTROLS);

  const seen = [await see('arrows')];

  for (const name of ['numpad', 'ijklm', 'wasdx', 'ijkl-ctrl', 'wasd-space']) {
    await step('ArrowRight');
    seen.push(await see(name));
  }

  expect(new Set(seen.map(({ sha256 }) => sha256)).size).toBe(seen.length);

  await step('ArrowDown', 'Enter');
  await see('press a key');
  await step('KeyE');
  await see('my keys');
  await step('Escape');
  await see('main menu');
  await played.expectSameInNode();
  expect(await savedKeys(page)).toMatchObject({ choice: 'own', own: { up: ['KeyE'] } });
  expect(await page.pageErrors()).toEqual([]);
});

test('the chosen keys survive a reload and Quit, and nonsense in the storage does not', async ({
  page,
}) => {
  const canvas = await openGame(page);
  const arrows = await readFrame(canvas);

  await press(page, ...TO_CONTROLS, 'ArrowLeft', 'Escape', ...Array(4).fill('ArrowUp'));
  const chosen = await readFrame(canvas);

  expect(chosen).not.toEqual(arrows);
  await page.reload();
  await expect(canvas).toBeFocused();
  await page.clock.runFor(200);
  expect(await readFrame(canvas)).toEqual(chosen);

  // Quit, then confirm, with the keys of the set itself.
  await press(page, 'KeyW', 'Space', 'KeyS', 'Space');
  await page.clock.runFor(200);
  expect(await readFrame(canvas)).toEqual(chosen);

  await page.evaluate((key) => localStorage.setItem(key, '{"choice":["?"]}'), STORAGE_KEY);
  await page.reload();
  await expect(canvas).toBeFocused();
  await page.clock.runFor(200);
  expect(await readFrame(canvas)).toEqual(arrows);
  expect(await page.pageErrors()).toEqual([]);
});

test('Ctrl hits with the letters of its set, which the browser then does not take as shortcuts', async ({
  page,
}) => {
  await page.addInitScript((key) => {
    localStorage.setItem(key, '{"choice":"ijkl-ctrl"}');
    globalThis.kept = [];
    // After the game's own listener, on the way up.
    globalThis.addEventListener('keydown', (event) => {
      globalThis.kept.push([event.code, event.defaultPrevented]);
    });
  }, STORAGE_KEY);
  await openGame(page);
  await press(page, 'Enter');
  await page.clock.runFor(4500);
  await page.evaluate(() => (globalThis.kept = []));
  await page.keyboard.down('ControlLeft');

  for (const code of ['KeyI', 'KeyJ', 'KeyK', 'KeyL', 'KeyU']) {
    await page.keyboard.press(code);
  }

  await page.keyboard.up('ControlLeft');
  expect(await page.evaluate(() => globalThis.kept)).toEqual([
    // Ctrl alone and with any other letter is still the browser's.
    ['ControlLeft', false],
    ['KeyI', true],
    ['KeyJ', true],
    ['KeyK', true],
    ['KeyL', true],
    ['KeyU', false],
  ]);
  expect(await page.pageErrors()).toEqual([]);
});
