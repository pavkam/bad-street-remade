import { expect, test } from 'playwright/test';
import { PNG } from 'pngjs';
import { confirmLastRow, openGame } from './page.mjs';

const SECOND = 1000;
const BUBBLE = [88, 52];
const BACK = [23, 94];
const STORAGE_KEY = 'bad-street-remade.high-scores';

/** Clicks the canvas at a place in percentages of it. */
async function click(page, canvas, [x, y]) {
  const { width, height } = await canvas.boundingBox();

  await canvas.click({ position: { x: (width * x) / 100, y: (height * y) / 100 } });
  await page.clock.runFor(200);
}

/** Chooses High Scores, five rows below the top of the menu. */
async function showHighScores(page) {
  for (let row = 0; row < 5; row++) {
    await page.keyboard.press('ArrowDown');
  }

  await page.keyboard.press('Enter');
}

/** A page with one score of the player's own, whose sharing and clipboard only take notes. */
async function openWithScore(page, { sheet }) {
  await page.addInitScript(
    ([key, hasSheet]) => {
      globalThis.shared = [];
      globalThis.copied = [];
      localStorage.setItem(key, localStorage.getItem(key) ?? '[{"name":"ALX","score":12345}]');
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (text) => void globalThis.copied.push(text) },
      });

      if (hasSheet) {
        Navigator.prototype.share = async (message) => void globalThis.shared.push(message);
      } else {
        delete Navigator.prototype.share;
      }
    },
    [STORAGE_KEY, sheet],
  );

  return openGame(page);
}

test('the high scores survive a reload and Quit', async ({ page }) => {
  const canvas = await openWithScore(page, { sheet: false });
  const leader = () => canvas.screenshot();

  await confirmLastRow(page);
  await page.clock.runFor(SECOND);
  const before = await leader();

  expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toContain('12345');
  await page.reload();
  await expect(canvas).toBeFocused();
  await page.clock.runFor(SECOND);
  expect((await leader()).equals(before)).toBe(true);
  expect(await page.pageErrors()).toEqual([]);
});

test('Granny shares the best score with the key and with a click, and says so', async ({
  page,
}) => {
  const canvas = await openWithScore(page, { sheet: false });

  // On the menu S is no more than a letter.
  await page.keyboard.press('s');
  await page.clock.runFor(200);
  expect(await page.evaluate(() => globalThis.copied)).toEqual([]);

  await showHighScores(page);
  await page.clock.runFor(200);
  const offered = await canvas.screenshot({ path: 'test-results/share-offer.png' });

  await page.keyboard.press('s');
  await page.clock.runFor(200);
  const copied = await canvas.screenshot({ path: 'test-results/share-copied.png' });

  expect(copied.equals(offered)).toBe(false);
  await click(page, canvas, BUBBLE);

  const texts = await page.evaluate(() => globalThis.copied);

  expect(texts).toHaveLength(2);
  expect(new Set(texts).size).toBe(1);
  expect(texts[0]).toContain('12,345');
  expect(texts[0]).toContain('https://pavkam.dev/bsb/');

  // The table stays up for sharing, and goes with its own button.
  await click(page, canvas, BACK);
  await click(page, canvas, BUBBLE);
  expect(await page.evaluate(() => globalThis.copied)).toHaveLength(2);
  expect(await page.pageErrors()).toEqual([]);
});

test('S shares nothing when it is a key of the fight, and the bubble still does', async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem('bad-street-remade.keys', '{"choice":"wasdx"}'),
  );
  const canvas = await openWithScore(page, { sheet: false });

  await showHighScores(page);
  await page.clock.runFor(200);
  await click(page, canvas, BUBBLE);
  expect(await page.evaluate(() => globalThis.copied)).toHaveLength(1);
  await page.keyboard.press('s');
  await page.clock.runFor(200);
  expect(await page.evaluate(() => globalThis.copied)).toHaveLength(1);
  // It left the table instead, as any other key of the fight does.
  await click(page, canvas, BUBBLE);
  expect(await page.evaluate(() => globalThis.copied)).toHaveLength(1);
  expect(await page.pageErrors()).toEqual([]);
});

test('a device with a share sheet gets the score, the words and the address', async ({ page }) => {
  const canvas = await openWithScore(page, { sheet: true });

  await showHighScores(page);
  await page.clock.runFor(200);
  await click(page, canvas, BUBBLE);

  const [message] = await page.evaluate(() => globalThis.shared);

  expect(message.text).toContain('12,345');
  expect(message.url).toBe('https://pavkam.dev/bsb/');
  expect(await page.evaluate(() => globalThis.copied)).toEqual([]);
});

test('the page has its icons, and a picture and words for other sites', async ({
  page,
  request,
}) => {
  await page.goto(process.env.BADSTR_URL);

  const content = (name) =>
    page.locator(`meta[property="${name}"], meta[name="${name}"]`).getAttribute('content');
  const picture = async (address) => {
    const { pathname } = new URL(address, process.env.BADSTR_URL);
    const response = await request.get(
      new URL(pathname.replace('/bad-street-remade/', '/'), process.env.BADSTR_URL).href,
    );

    expect(response.status(), address).toBe(200);

    return PNG.sync.read(await response.body());
  };

  for (const name of ['description', 'og:title', 'og:description', 'og:image:alt']) {
    expect((await content(name)).length, name).toBeGreaterThan(10);
  }

  expect(await content('twitter:card')).toBe('summary_large_image');

  // Other sites fetch these from outside, so they are whole addresses.
  const home = await page.locator('link[rel="canonical"]').getAttribute('href');
  const card = await content('og:image');

  expect(await content('og:url')).toBe(home);
  expect(new URL(card).origin).toBe(new URL(home).origin);

  const { width, height } = await picture(card);

  expect([width, height].map(String)).toEqual([
    await content('og:image:width'),
    await content('og:image:height'),
  ]);

  for (const icon of await page.locator('link[rel="icon"], link[rel="apple-touch-icon"]').all()) {
    const { width: side, height: rows } = await picture(await icon.getAttribute('href'));

    expect(`${side}x${rows}`).toBe(await icon.getAttribute('sizes'));
  }
});

test('the published files send a visitor to the public address, and play inside its frame', async ({
  page,
}) => {
  const files = 'https://pavkam.dev/bad-street-remade/';

  // The public site, played by the local server.
  await page.route('https://pavkam.dev/**', async (route) => {
    const address = route.request().url();

    if (address === 'https://pavkam.dev/bsb/') {
      await route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><iframe src="/bad-street-remade/"></iframe>',
      });
    } else {
      const response = await route.fetch({
        url: new URL(address.slice(files.length), process.env.BADSTR_URL).href,
      });

      await route.fulfill({ response });
    }
  });

  await page.goto(files, { waitUntil: 'commit' });
  await page.waitForURL('https://pavkam.dev/bsb/');
  await expect(page.frameLocator('iframe').locator('#game')).toBeVisible();
  expect(page.frames().map((frame) => frame.url())).toEqual(['https://pavkam.dev/bsb/', files]);

  // The tester's addresses stay where they are.
  await page.goto(`${files}#god`);
  await expect(page.locator('#game')).toBeFocused();
  expect(page.url()).toBe(`${files}#god`);
});
