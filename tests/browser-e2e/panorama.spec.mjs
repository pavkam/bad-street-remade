import { expect, test } from 'playwright/test';
import { frameOf } from './node-game.mjs';
import { PNG } from 'pngjs';
import { PlayedPage } from './page.mjs';

test.use({ viewport: { width: 1280, height: 960 }, deviceScaleFactor: 1 });

test('the street scrolls on the composited page as it does in the game', async ({ page }) => {
  // It compares every device pixel many times over, which a busy machine does slowly.
  test.slow();

  const played = await PlayedPage.open(page);
  const { canvas } = played;

  // Give the page's stage the 960 × 720 the picture is sampled at (the page itself fits the
  // canvas to whatever stage the window leaves).
  await page.addStyleTag({ content: 'main { flex: none; width: 960px; height: 720px; }' });
  await expect.poll(async () => (await canvas.boundingBox()).height).toBe(720);

  const see = (name) =>
    played.see(name, async () => {
      // Subpixel camera movement is visible between world grid lines. Compare every device pixel.
      const { width, height, data } = PNG.sync.read(await canvas.screenshot());

      expect([width, height]).toEqual([960, 720]);

      return frameOf({ width, height, pixels: data });
    });

  await page.clock.runFor(3500);
  await played.press('Digit3');
  await page.clock.runFor(6000);
  await played.down('ArrowRight');
  await see('street');
  await page.clock.runFor(900);
  await played.down('Enter');
  await page.clock.runFor(450);
  await played.up('Enter');

  for (let sample = 1; sample <= 5; sample++) {
    await page.clock.runFor(900);
    await see(`walk ${sample}`);
  }

  await played.up('ArrowRight');

  const {
    playfield: { camera },
  } = await played.expectSameInNode();

  // The opening fills 40 columns; the walk has scrolled past them.
  expect(camera.worldColumn).toBeGreaterThan(50);
  expect(await page.pageErrors()).toEqual([]);
});
