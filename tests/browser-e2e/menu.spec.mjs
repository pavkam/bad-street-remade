import { expect, test } from 'playwright/test';
import { openGame, PlayedPage, readFrame, screenshotPixels, shownFrames } from './page.mjs';

test.use({ viewport: { width: 900, height: 760 }, deviceScaleFactor: 1 });

test('the title and pause menus match the game in Node, including selection, settings, help and scores', async ({
  page,
}, info) => {
  const played = await PlayedPage.open(page);
  const { canvas } = played;

  await page.addStyleTag({ content: 'main { flex: none; width: 640px; height: 480px; }' });
  await expect.poll(async () => (await canvas.boundingBox()).height).toBe(480);

  async function see(name, selected) {
    const { frame, pixels } = await screenshotPixels(
      canvas,
      info.outputPath(`${name}.png`),
      [640, 480],
    );

    // The cursor bar begins at x=8. Sample the margin before the first letter.
    if (selected !== undefined) {
      const start = (selected * 320 + 9) * 4;

      expect([...pixels.subarray(start, start + 4)], name).toEqual([255, 255, 85, 255]);
    }

    return played.see(name, () => frame);
  }

  async function press(...codes) {
    for (const code of codes) {
      await played.press(code);
      await page.clock.runFor(150);
    }
  }

  await page.clock.runFor(3500);
  // The menu was drawn before the canvas took this size, and a still screen is not drawn again.
  // Move the bar away and back.
  await press('ArrowDown', 'ArrowUp');
  await see('start', 45);
  await press('ArrowDown', 'ArrowRight');
  await see('street two', 62);
  await press('ArrowDown', 'Enter');
  await see('muted', 79);
  await press('Enter', 'ArrowDown', 'Enter');
  await see('music off', 96);
  await press('ArrowDown', 'Enter');
  await see('controls', 156);
  await press('Escape', 'ArrowDown', 'Enter');
  await see('scores');
  await press('Escape', 'ArrowDown', 'Enter');
  await see('credits of the original');
  await press('Enter');
  await see('credits', 156);
  await press('Escape', 'ArrowDown', 'ArrowDown', 'Enter');
  await page.clock.runFor(4400);
  await press('Escape');
  const paused = await see('pause', 48);
  const held = await shownFrames(page);

  await page.clock.runFor(10500);
  expect(await shownFrames(page)).toBe(held);
  expect(await readFrame(canvas)).toEqual(paused);

  await press('ArrowDown', 'ArrowDown', 'Enter');
  await see('music on', 82);
  await press('ArrowUp', 'Enter');
  await see('paused and muted', 65);
  await press('ArrowUp', 'ArrowUp', 'Enter');
  await see('leave confirmation', 98);
  await press('Escape', 'Escape');
  await page.clock.runFor(500);
  expect(await played.see('resumed')).not.toEqual(paused);

  const game = await played.expectSameInNode();

  expect(game.session.active.streetIndex).toBe(1);
  expect(game.audio.musicEnabled).toBe(true);
  expect(game.audio.soundEnabled).toBe(false);
  expect(await page.pageErrors()).toEqual([]);
});

test('clicking the displayed rows works after resizing, including both stage arrows and confirmed exits', async ({
  page,
}) => {
  const canvas = await openGame(page);
  const opening = await readFrame(canvas);
  const size = page.viewportSize();
  const room = await canvas.boundingBox();

  async function click(x, y) {
    const box = await canvas.boundingBox();

    await page.mouse.click(box.x + (box.width * x) / 100, box.y + (box.height * y) / 100);
    await page.clock.runFor(150);
  }

  await page.clock.runFor(3500);
  await click(39, 32);
  const second = await readFrame(canvas);

  await click(35, 32);
  expect(await readFrame(canvas)).not.toEqual(second);
  await click(39, 32);
  expect(await readFrame(canvas)).toEqual(second);
  await page.setViewportSize({ width: 620, height: 500 });
  // The canvas is small until it refits. Click the rows once it fills the new window.
  await expect
    .poll(async () => {
      const { width, height } = await canvas.boundingBox();

      return width <= 620 && height > 400;
    })
    .toBe(true);
  await click(16, 24);
  await page.clock.runFor(4500);
  await page.keyboard.down('ArrowDown');
  await page.keyboard.press('Escape');
  // Simulate key repeat both before the next game tick and once the menu is up.
  await page.keyboard.down('ArrowDown');
  await page.clock.runFor(200);
  const pause = await readFrame(canvas);

  await page.keyboard.down('ArrowDown');
  await page.clock.runFor(150);
  await page.keyboard.up('ArrowDown');
  expect(await readFrame(canvas)).toEqual(pause);

  await click(18, 60);
  expect(await readFrame(canvas)).not.toEqual(pause);
  await click(43, 94); // Inside the right edge of the score table's Back button.
  await click(18, 69);
  await click(18, 59);
  const title = await readFrame(canvas);

  await click(18, 75);
  expect(await readFrame(canvas)).not.toEqual(title);
  await click(18, 51);
  expect(await readFrame(canvas)).not.toEqual(opening);
  // A new game opens on its credits. Draw them at the size the page opened with.
  await page.setViewportSize(size);
  // The canvas has to refit before the new game draws at that size.
  await expect.poll(() => canvas.boundingBox()).toEqual(room);
  await click(18, 75);
  await click(18, 59);
  expect(await readFrame(canvas)).toEqual(opening);
  await expect(page.getByRole('status')).toBeHidden();
  expect(await page.pageErrors()).toEqual([]);
});

test('the cat on the title menu opens the source in a new tab, from inside a frame too', async ({
  page,
  context,
}) => {
  const repository = 'https://github.com/pavkam/bad-street-remade';

  // Nothing leaves the machine: the new tab gets a page of the test's own.
  await context.route('https://github.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: 'the source' }),
  );
  await page.route('**/framed.html', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><style>body{margin:0}iframe{display:block;width:100%;height:100vh;border:0}</style><iframe src="/index.html" title="Bad Street Brawler Remade" allow="autoplay; fullscreen"></iframe>',
    }),
  );

  async function clickTheCat(canvas) {
    await expect(canvas).toBeFocused();
    // The menu is drawn on the game's first turn.
    await page.waitForTimeout(400);
    const box = await canvas.boundingBox();
    const cat = [box.x + box.width * 0.94, box.y + box.height * 0.92];

    await page.mouse.move(...cat);
    await expect(canvas).toHaveCSS('cursor', 'pointer');
    const [opened] = await Promise.all([context.waitForEvent('page'), page.mouse.click(...cat)]);

    expect(opened.url()).toBe(repository);
    await opened.close();
    // The picture beside the cat leads nowhere and chooses nothing.
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.5);
    await expect(canvas).toHaveCSS('cursor', 'auto');
  }

  await page.goto(process.env.BADSTR_URL);
  await clickTheCat(page.locator('#game'));
  await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/$/);

  await page.goto(new URL('framed.html', process.env.BADSTR_URL).href);
  await clickTheCat(page.frameLocator('iframe').locator('#game'));
  expect(await page.pageErrors()).toEqual([]);
});
