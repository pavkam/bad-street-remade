import { expect, test } from 'playwright/test';
import { openGame, readFrame } from './page.mjs';

test('the launch screen and credits work while the game is still downloading', async ({ page }) => {
  const bundle = Promise.withResolvers();

  await page.route('**/dist/browser-bundle.js', async (route) => {
    await bundle.promise;
    await route.continue();
  });
  await page.goto(process.env.BADSTR_URL, { waitUntil: 'commit' });

  const canvas = page.locator('#game');
  const credits = page.getByRole('button', { name: 'Credits' });
  const dialog = page.getByRole('dialog', { name: 'Credits' });
  const play = page.getByRole('button', { name: 'Play' });

  await expect(page.getByRole('status')).toContainText('Loading');
  await expect(play).toBeHidden();
  const loading = await canvas.boundingBox();

  expect(loading.width / loading.height).toBeCloseTo(4 / 3, 2);
  await credits.click();
  await expect(dialog).toContainText('Andrew Davie');
  await expect(dialog).toContainText('David Pentecost');
  await expect(dialog).toContainText('Russel Comte');
  await expect(dialog).toContainText('Alexandru Ciobanu');

  bundle.resolve();
  await expect(play).toBeEnabled();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(credits).toBeFocused();
  const ready = await canvas.boundingBox();

  expect(Math.abs(ready.width - loading.width)).toBeLessThan(2);
  await play.click();
  await expect(canvas).toBeFocused();
  await expect(credits).toBeHidden();
  await page.keyboard.press('Control+x');
  await expect(credits).toBeVisible();
  await credits.click();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'Restart' })).toBeEnabled();
});

// The splash uses its own pixels. The menu uses the room available in whole device pixels.
const windows = [
  { name: 'a small window', viewport: { width: 700, height: 560 }, ratio: 1 },
  { name: 'a wide window', viewport: { width: 1600, height: 900 }, ratio: 1 },
  { name: 'a dense display', viewport: { width: 900, height: 800 }, ratio: 2 },
];

for (const { name, viewport, ratio } of windows) {
  test.describe(name, () => {
    test.use({ viewport, deviceScaleFactor: ratio });

    test('the canvas fits 4:3 inside the page and the menu uses whole device pixels', async ({
      page,
    }) => {
      const canvas = await openGame(page);
      const box = await canvas.boundingBox();
      const stage = await page.locator('main').boundingBox();

      expect(box.width).toBeGreaterThan(0);
      expect(box.width / box.height).toBeCloseTo(4 / 3, 1);
      expect(box.width * ratio).toBeCloseTo(Math.round(box.width * ratio), 3);
      expect(box.x).toBeGreaterThanOrEqual(stage.x - 0.5);
      expect(box.y + box.height).toBeLessThanOrEqual(stage.y + stage.height + 0.5);
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
      // Straight after Play the picture is the full-color splash.
      expect(await readFrame(canvas)).toMatchObject({ width: 320, height: 200 });
      await page.clock.runFor(6500);
      expect(await readFrame(canvas)).toMatchObject({
        width: Math.round(box.width * ratio),
        height: Math.round(box.height * ratio),
      });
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

  expect(await page.evaluate(() => globalThis.taken)).toMatchObject({
    KeyA: true,
    'Meta+KeyC': false,
    'Control+KeyC': false,
  });
});
