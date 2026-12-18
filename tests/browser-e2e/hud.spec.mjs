import { expect, test } from 'playwright/test';
import { frameOf } from './node-game.mjs';
import { PlayedPage, screenshotPixels } from './page.mjs';

test.use({ viewport: { width: 1280, height: 960 }, deviceScaleFactor: 1 });

// Compare regions of the same playthrough so repainting the artwork needs no new screenshots.
function strip(pixels, x, y, width) {
  const rows = [];

  for (let row = 0; row < 8; row++) {
    const start = ((y + row) * 320 + x) * 4;

    rows.push(pixels.subarray(start, start + width * 4));
  }

  return Buffer.concat(rows);
}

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
  const menu = await see('menu');
  const blankHeader = strip(menu, 256, 24, 56);
  const lives = strip(menu, 16, 16, 48);
  const zero = strip(menu, 8, 8, 48);

  expect(strip(menu, 256, 0, 56), 'leader initials').not.toEqual(blankHeader);
  expect(lives, 'first player lives').not.toEqual(strip(menu, 16, 24, 48));
  expect(zero, 'first player score').not.toEqual(strip(menu, 8, 24, 48));

  await played.press('Digit2');
  await page.clock.runFor(300);
  await played.press('Digit3');
  await page.clock.runFor(500);
  const card = await see('two-player-card');

  expect(strip(card, 256, 0, 56), 'leader cleared').toEqual(blankHeader);
  expect(strip(card, 24, 0, 56), 'first turn label').not.toEqual(blankHeader);
  expect(strip(card, 240, 8, 48), 'second player score').toEqual(zero);
  expect(strip(card, 248, 16, 48), 'second player lives').toEqual(lives);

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

  expect(strip(street, 152, 0, 24), 'released clock').not.toEqual(strip(card, 152, 0, 24));
  expect(strip(street, 96, 16, 48), 'enemy label').not.toEqual(strip(card, 96, 16, 48));
  expect(strip(street, 152, 16, 88), 'enemy stamina').not.toEqual(strip(card, 152, 16, 88));
  expect(strip(street, 248, 16, 48), 'second player lives after entry').toEqual(lives);
  await played.expectSameInNode();
  expect(await page.pageErrors()).toEqual([]);
});
