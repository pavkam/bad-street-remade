import { expect, test } from 'playwright/test';
import { fileBitmap } from '../adapters/artwork.mjs';
import { frameOf } from './node-game.mjs';
import { PlayedPage, screenshotPixels } from './page.mjs';

const background = fileBitmap('assets/graphics/hud/background.png');

test.use({ viewport: { width: 1280, height: 960 }, deviceScaleFactor: 1 });

// Compare the ink in two places even if the background underneath them differs.
function strip(pixels, x, y, width) {
  const screen = new Uint32Array(pixels.buffer, pixels.byteOffset, pixels.byteLength / 4);
  const ink = new Uint32Array(width * 8);

  for (let row = 0; row < 8; row++) {
    const source = Math.floor(((y + row) * background.height) / 32) * background.width;

    for (let column = 0; column < width; column++) {
      const color = screen[(y + row) * 320 + x + column];
      const behind =
        background.pixels[source + Math.floor(((x + column) * background.width) / 320)];

      if (color !== behind) {
        ink[row * width + column] = color;
      }
    }
  }

  return ink;
}

test('the one-player card shows the leader next to the first player', async ({ page }) => {
  const played = await PlayedPage.open(page);

  await page.addStyleTag({ content: 'main { flex: none; width: 960px; height: 720px; }' });
  await expect.poll(async () => (await played.canvas.boundingBox()).height).toBe(720);
  await page.clock.runFor(6500);
  await played.press('Digit3');
  await page.clock.runFor(500);
  const card = await screenshotPixels(played.canvas);

  expect(strip(card, 268, 2, 24), 'leader initials').not.toEqual(new Uint32Array(24 * 8));
  await played.see('single-player-card', () => frameOf({ width: 320, height: 200, pixels: card }));
  await played.expectSameInNode();
});

test('the second player replaces the leader and the clock waits for street entry', async ({
  page,
}, info) => {
  const played = await PlayedPage.open(page);

  await page.addStyleTag({ content: 'main { flex: none; width: 960px; height: 720px; }' });
  await expect.poll(async () => (await played.canvas.boundingBox()).height).toBe(720);

  async function see(name) {
    const pixels = await screenshotPixels(played.canvas, info.outputPath(`${name}.png`));

    await played.see(name, () => frameOf({ width: 320, height: 200, pixels }));

    return pixels;
  }

  await page.clock.runFor(6500);
  await see('menu');
  const blankHeader = new Uint32Array(56 * 8);

  await played.press('Digit2');
  await page.clock.runFor(300);
  await played.press('Digit3');
  await page.clock.runFor(500);
  const card = await see('two-player-card');

  const lives = strip(card, 32, 22, 48);
  const zero = strip(card, 32, 12, 48);

  expect(lives, 'first player lives').not.toEqual(new Uint32Array(48 * 8));
  expect(zero, 'first player score').not.toEqual(new Uint32Array(48 * 8));
  expect(strip(card, 236, 2, 56), 'leader cleared').toEqual(blankHeader);
  expect(strip(card, 32, 2, 56), 'first turn label').not.toEqual(blankHeader);
  expect(strip(card, 236, 12, 48), 'second player score').toEqual(zero);
  expect(strip(card, 236, 22, 48), 'second player lives').toEqual(lives);

  await page.clock.runFor(1600);
  const entry = await see('scrolling');

  const panelBytes = 320 * 32 * 4;

  expect(
    entry.subarray(0, panelBytes).equals(card.subarray(0, panelBytes)),
    'HUD held during entry',
  ).toBe(true);
  expect(
    entry.subarray(panelBytes).equals(card.subarray(panelBytes)),
    'street started scrolling',
  ).toBe(false);
  await page.clock.runFor(3500);
  const street = await see('street');

  expect(strip(street, 152, 2, 24), 'released clock').not.toEqual(strip(card, 152, 2, 24));
  expect(strip(street, 96, 22, 48), 'enemy label').not.toEqual(strip(card, 96, 22, 48));
  expect(strip(street, 148, 22, 88), 'enemy stamina').not.toEqual(strip(card, 148, 22, 88));
  expect(strip(street, 236, 22, 48), 'second player lives after entry').toEqual(lives);
  // The clock is paused. Resizing should leave every sampled HUD pixel unchanged.
  await page.addStyleTag({ content: 'main { width: 640px; height: 480px; }' });
  await expect.poll(async () => (await played.canvas.boundingBox()).height).toBe(480);
  const resized = await screenshotPixels(played.canvas, info.outputPath('resized.png'), [640, 480]);

  expect(
    resized.subarray(0, panelBytes).equals(street.subarray(0, panelBytes)),
    'resized HUD',
  ).toBe(true);
  await played.expectSameInNode();
  expect(await page.pageErrors()).toEqual([]);
});
