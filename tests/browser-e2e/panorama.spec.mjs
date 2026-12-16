import { expect, test } from 'playwright/test';
import { PNG } from 'pngjs';
import { frameOf } from './node-game.mjs';
import { PlayedPage } from './page.mjs';

const width = 320;
const height = 200;

test.use({ viewport: { width: 1280, height: 960 }, deviceScaleFactor: 1 });

// The shipped page scales its 320×200 Canvas to 960×720. Sample the center of
// every game pixel from Chromium's composited screenshot, including the HUD.
async function screenshotPixels(canvas) {
  const image = PNG.sync.read(await canvas.screenshot());

  expect([image.width, image.height]).toEqual([960, 720]);
  const pixels = Buffer.alloc(width * height * 4);

  for (let y = 0; y < height; y++) {
    const row = Math.floor(((y + 0.5) * image.height) / height) * image.width;

    for (let x = 0; x < width; x++) {
      const column = Math.floor(((x + 0.5) * image.width) / width);
      const source = (row + column) * 4;

      image.data.copy(pixels, (y * width + x) * 4, source, source + 4);
    }
  }

  return pixels;
}

test('the street scrolls on the composited page as it does in the game', async ({ page }) => {
  const played = await PlayedPage.open(page);
  const { canvas } = played;

  // Give the page's stage the 960 × 720 the picture is sampled at (the page itself fits the
  // canvas to whatever stage the window leaves).
  await page.addStyleTag({ content: 'main { flex: none; width: 960px; height: 720px; }' });
  await expect.poll(async () => (await canvas.boundingBox()).height).toBe(720);

  const see = (name) =>
    played.see(name, async () =>
      frameOf({ width, height, pixels: await screenshotPixels(canvas) }),
    );

  await page.clock.runFor(6500);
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

  const { camera } = await played.expectSameInNode();

  // The opening fills 40 columns; the walk has scrolled past them.
  expect(camera.worldColumn).toBeGreaterThan(50);
  expect(await page.pageErrors()).toEqual([]);
});
