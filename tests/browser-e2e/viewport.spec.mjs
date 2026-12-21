import { expect, test } from 'playwright/test';
import { openGame, readFrame } from './page.mjs';

test('the page reports loading, then shows the game without a start page', async ({ page }) => {
  const bundle = Promise.withResolvers();

  await page.route('**/dist/browser-bundle.js', async (route) => {
    await bundle.promise;
    await route.continue();
  });
  await page.goto(process.env.BADSTR_URL, { waitUntil: 'commit' });

  const canvas = page.locator('#game');
  const credits = page.getByRole('button', { name: 'Credits' });
  const dialog = page.getByRole('dialog', { name: 'Credits' });

  await expect(page.getByRole('status')).toContainText('Loading');
  const loading = await canvas.boundingBox();

  expect(loading.width / loading.height).toBeCloseTo(4 / 3, 2);
  bundle.resolve();
  await expect(page.getByRole('status')).toBeHidden();
  await expect(canvas).toBeFocused();
  await expect(page.getByRole('button', { name: 'Play' })).toHaveCount(0);
  const ready = await canvas.boundingBox();

  expect(Math.abs(ready.width - loading.width)).toBeLessThan(2);

  await credits.click();
  await expect(dialog).toContainText('Andrew Davie');
  await expect(dialog).toContainText('David Pentecost');
  await expect(dialog).toContainText('Russel Comte');
  await expect(dialog).toContainText('Alexandru Ciobanu');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(canvas).toBeFocused();
});

test('sound stays locked until the first key, which still plays the game', async ({ page }) => {
  await page.addInitScript(() => {
    const NativeContext = globalThis.AudioContext;

    globalThis.contexts = [];
    globalThis.AudioContext = class extends NativeContext {
      constructor() {
        super();
        globalThis.contexts.push(this);
      }
    };
  });
  const canvas = await openGame(page);
  const states = () => page.evaluate(() => globalThis.contexts.map(({ state }) => state));

  expect(await states()).toEqual([]);
  const opening = await readFrame(canvas);

  await page.keyboard.press('Enter');
  await page.clock.runFor(200);
  await expect.poll(states).toEqual(['running']);
  // The key that unlocked the sound also skipped the opening credits.
  expect(await readFrame(canvas)).not.toEqual(opening);
  expect(await page.pageErrors()).toEqual([]);
});

// The canvas fills the room, with a bound on the amount of work per refresh.
const windows = [
  { name: 'a small window', viewport: { width: 700, height: 560 }, ratio: 1 },
  { name: 'a wide window', viewport: { width: 1600, height: 900 }, ratio: 1 },
  { name: 'a dense display', viewport: { width: 900, height: 800 }, ratio: 2 },
];

for (const { name, viewport, ratio } of windows) {
  test.describe(name, () => {
    test.use({ viewport, deviceScaleFactor: ratio });

    test('the canvas fits 4:3 and caps the size of the rendered menu', async ({ page }) => {
      const canvas = await openGame(page);
      const box = await canvas.boundingBox();
      const stage = await page.locator('main').boundingBox();

      expect(box.width).toBeGreaterThan(0);
      expect(box.width / box.height).toBeCloseTo(4 / 3, 1);
      expect(box.width * ratio).toBeCloseTo(Math.round(box.width * ratio), 3);
      expect(box.x).toBeGreaterThanOrEqual(stage.x - 0.5);
      expect(box.y + box.height).toBeLessThanOrEqual(stage.y + stage.height + 0.5);
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
      await page.clock.runFor(3500);
      const resolution =
        box.width * ratio > 960
          ? { width: 960, height: 720 }
          : { width: Math.round(box.width * ratio), height: Math.round(box.height * ratio) };

      expect(await readFrame(canvas)).toMatchObject(resolution);
    });
  });
}

test.describe('resizing the window', () => {
  test.use({ viewport: { width: 1280, height: 1100 }, deviceScaleFactor: 1 });

  test('refits the canvas to the new room', async ({ page }) => {
    const canvas = await openGame(page);
    const before = await canvas.boundingBox();

    await page.setViewportSize({ width: 700, height: 560 });
    await expect.poll(async () => (await canvas.boundingBox()).width).toBeLessThan(before.width);
    await page.setViewportSize({ width: 1280, height: 1100 });
    await expect.poll(async () => (await canvas.boundingBox()).width).toBe(before.width);
  });
});

test("browser shortcuts stay the browser's while the game has the focus", async ({ page }) => {
  await openGame(page);
  await page.evaluate(() => {
    globalThis.taken = {};
    globalThis.addEventListener('keydown', ({ code, metaKey, ctrlKey, defaultPrevented }) => {
      globalThis.taken[`${metaKey ? 'Meta+' : ''}${ctrlKey ? 'Control+' : ''}${code}`] =
        defaultPrevented;
    });
  });

  await page.keyboard.press('a');
  await page.keyboard.press('Meta+c');
  await page.keyboard.press('Control+c');
  await page.keyboard.press('Control+ArrowRight');

  expect(await page.evaluate(() => globalThis.taken)).toMatchObject({
    KeyA: true,
    'Meta+KeyC': false,
    'Control+KeyC': false,
    // Control alone is left to the browser; with an arrow it is the game's.
    'Control+ControlLeft': false,
    'Control+ArrowRight': true,
  });
});
