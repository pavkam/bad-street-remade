import { expect } from 'playwright/test';
import { PNG } from 'pngjs';
import { seededRandom } from './seeded-random.mjs';
import { frameOf, playInNode } from './node-game.mjs';

export async function openGame(page, url = process.env.BADSTR_URL) {
  // Seed only this browser context, before the shipped module or its audio code runs.
  await page.addInitScript(`Math.random = (${seededRandom})();`);
  // Count the pictures the game puts on its canvas.
  await page.addInitScript(() => {
    const { prototype } = globalThis.CanvasRenderingContext2D;
    const { putImageData } = prototype;

    globalThis.shownFrames = 0;

    prototype.putImageData = function (...args) {
      globalThis.shownFrames++;

      return putImageData.apply(this, args);
    };
  });
  await page.clock.install({ time: new Date('2000-01-01T12:00:00Z') });
  await page.goto(url);
  await page.clock.pauseAt(new Date('2000-01-01T13:00:00Z'));
  const play = page.getByRole('button', { name: 'Play' });
  const canvas = page.locator('#game');

  await expect(play).toBeEnabled();
  await play.click();
  await expect(canvas).toBeFocused();
  await expect(play).toBeHidden();

  return canvas;
}

/**
 * What a page of an author's own lets a test read of its game: the stage number, the stage clock and the
 * street the player stands in. The page keeps its `BrowserGame` in `globalThis.trialGame`, and a
 * `BrowserGame` keeps its game private (nothing in the game needs it public), so this is the one place
 * that reaches for it.
 */
export function readGameState(page) {
  return page.evaluate(() => {
    const { session } = globalThis.trialGame.game;

    return {
      stageNumber: session.active.stageNumber,
      secondsRemaining: session.secondsRemaining,
      streetId: session.active.streetId,
    };
  });
}

/** How many pictures the game has shown since the page was opened. */
export function shownFrames(page) {
  return page.evaluate(() => globalThis.shownFrames);
}

// The shipped page scales its 320×200 Canvas to 960×720. Sample the center of
// every game pixel from Chromium's composited screenshot, including the HUD.
export async function screenshotPixels(canvas, path) {
  const width = 320;
  const height = 200;
  const image = PNG.sync.read(await canvas.screenshot({ path }));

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

export async function readFrame(canvas) {
  return canvas.evaluate(async (element) => {
    const { width, height } = element;
    const pixels = element.getContext('2d').getImageData(0, 0, width, height).data;
    const bytes = await crypto.subtle.digest('SHA-256', pixels);
    const sha256 = Array.from(new Uint8Array(bytes), (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join('');

    return { width, height, sha256 };
  });
}

/** The `key` value of a pressed key, as the page turns it into a character. */
const CHARACTERS = { Enter: '\r' };

/**
 * A page that is played and then compared with the same game in Node. Keys go through here, so that each
 * is known by the picture it followed; `see` keeps what the canvas shows.
 */
export class PlayedPage {
  keys = [];
  seen = [];

  constructor(page, canvas) {
    this.page = page;
    this.canvas = canvas;
  }

  static async open(page) {
    return new PlayedPage(page, await openGame(page));
  }

  async down(code) {
    await this.note('press', code);
    await this.page.keyboard.down(code);
  }

  async up(code) {
    await this.note('release', code);
    await this.page.keyboard.up(code);
  }

  async press(code) {
    await this.down(code);
    await this.up(code);
  }

  async note(action, code) {
    this.keys.push({
      after: await shownFrames(this.page),
      action,
      code,
      character: CHARACTERS[code] ?? /^Digit(\d)$/.exec(code)?.[1],
    });
  }

  /** Keeps what the canvas shows now (or the picture `read` finds) under `name`; returns it. */
  async see(name, read = readFrame) {
    const frame = await read(this.canvas);

    this.seen.push({ name, count: await shownFrames(this.page), frame });

    return frame;
  }

  /** Everything seen is what the game shows in Node with the same keys. Returns the Node game's end. */
  async expectSameInNode() {
    const node = await playInNode(this.keys, this.seen.at(-1).count);

    for (const { name, count, frame } of this.seen) {
      expect(frame, `${name}, picture ${count}`).toEqual(frameOf(node.pictures[count - 1]));
    }

    return node.game;
  }
}
