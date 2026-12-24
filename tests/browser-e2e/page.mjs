import { expect } from 'playwright/test';
import { PNG } from 'pngjs';
import { seededRandom } from './seeded-random.mjs';
import { frameOf, playInNode } from './node-game.mjs';

/** A little more than one turn of the game, in milliseconds. */
const FIRST_TURN_MS = 56;

export async function openGame(page, url = process.env.BADSTR_URL) {
  // Seed only this browser context, before the shipped module or its audio code runs.
  await page.addInitScript(`Math.random = (${seededRandom})();`);
  // Count the pictures the game puts on its canvas.
  await page.addInitScript(() => {
    const { prototype } = globalThis.CanvasRenderingContext2D;
    const { putImageData } = prototype;

    globalThis.shownFrames = 0;
    globalThis.refreshTimes = {};
    let start;

    // The clock stands still from here until the game has started, so this is the game's first moment.
    // Its first picture comes a turn later.
    globalThis.addEventListener('DOMContentLoaded', () => {
      start = performance.now();
    });

    prototype.putImageData = function (...args) {
      if (globalThis.refreshing) {
        globalThis.refreshTimes[globalThis.shownFrames] = performance.now() - start;
      }

      globalThis.shownFrames++;

      return putImageData.apply(this, args);
    };
  });
  // The game starts as soon as the page has loaded, so the clock stands still before that.
  await page.clock.install({ time: new Date('2000-01-01T12:00:00Z') });
  await page.clock.pauseAt(new Date('2000-01-01T13:00:00Z'));
  // Observe the actual refresh times of the controlled browser, including partial turns.
  await page.addInitScript(() => {
    const schedule = globalThis.requestAnimationFrame.bind(globalThis);

    globalThis.requestAnimationFrame = (draw) =>
      schedule((time) => {
        globalThis.refreshing = true;

        try {
          draw(time);
        } finally {
          globalThis.refreshing = false;
        }
      });
  });
  await page.goto(url);
  const canvas = page.locator('#game');

  // The game takes the focus as it starts. It opens on its menu, which it draws on its first turn, and
  // the clock stands still: pass that one turn.
  await expect(canvas).toBeFocused();
  await page.clock.runFor(FIRST_TURN_MS);
  await expect.poll(() => shownFrames(page)).toBeGreaterThan(0);

  return canvas;
}

/** The promenade example records each new game in its onStart callback. */
export function readGameState(page) {
  return page.evaluate(() => {
    const { session } = globalThis.trialGame;

    return {
      stageNumber: session.active.stageNumber,
      secondsRemaining: session.secondsRemaining,
      streetIndex: session.active.streetIndex,
    };
  });
}

/** How many pictures the game has shown since the page was opened. */
export function shownFrames(page) {
  return page.evaluate(() => globalThis.shownFrames);
}

/** Compare the whole composited frame with Node and sample the logical grid for HUD assertions. */
export async function screenshotPixels(canvas, path, size = [960, 720]) {
  const width = 320;
  const height = 200;
  const image = PNG.sync.read(await canvas.screenshot({ path }));

  expect([image.width, image.height]).toEqual(size);
  const pixels = Buffer.alloc(width * height * 4);

  for (let y = 0; y < height; y++) {
    const row = Math.floor(((y + 0.5) * image.height) / height) * image.width;

    for (let x = 0; x < width; x++) {
      const column = Math.floor(((x + 0.5) * image.width) / width);
      const source = (row + column) * 4;

      image.data.copy(pixels, (y * width + x) * 4, source, source + 4);
    }
  }

  return {
    frame: frameOf({ width: image.width, height: image.height, pixels: image.data }),
    pixels,
  };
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
      character: CHARACTERS[code] ?? /^(?:Digit|Key)([0-9A-Z])$/.exec(code)?.[1],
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
    const last = this.seen.at(-1);

    this.refreshTimes = await this.page.evaluate(() => globalThis.refreshTimes);
    const node = await playInNode(this.keys, last.count, last.frame, this.refreshTimes);

    for (const { name, count, frame } of this.seen) {
      expect(frame, `${name}, picture ${count}`).toEqual(node.pictures[count - 1]);
    }

    return node.game;
  }
}

/**
 * Opens the game on a stage of exactly this size. The page takes it before the game starts: a size
 * set later has the menu drawn a second time, a picture that the same game in Node does not show.
 */
export async function openStage(page, { width, height } = { width: 960, height: 720 }) {
  const rule = `main { flex: none; width: ${String(width)}px; height: ${String(height)}px; }`;

  await page.addInitScript((content) => {
    globalThis.document.addEventListener(
      'readystatechange',
      () => {
        const style = globalThis.document.createElement('style');

        style.textContent = content;
        globalThis.document.head.append(style);
      },
      { once: true },
    );
  }, rule);

  const played = await PlayedPage.open(page);

  expect((await played.canvas.boundingBox()).height).toBe(height);

  return played;
}

/** Confirms the way out at the foot of the menu: Quit on the title menu, Main Menu on the pause menu. */
export async function confirmLastRow(page) {
  for (const key of ['ArrowUp', 'Enter', 'ArrowDown', 'Enter']) {
    await page.keyboard.press(key);
  }
}
