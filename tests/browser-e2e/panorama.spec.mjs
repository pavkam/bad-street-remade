import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test } from 'playwright/test';
import { PNG } from 'pngjs';
import { replayClock } from '../replays/clock.mjs';
import { FROZEN_CARD_EXTRA_FRAMES, openGame } from './page.mjs';

const frozen = JSON.parse(readFileSync(new URL('./panorama.json', import.meta.url)));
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

// This 22×35 skyline patch occurs once in each frozen viewport, in both modes.
function skylineDigest(pixels, x) {
  const digest = createHash('sha256');

  for (let y = 38; y < 73; y++) {
    const start = (y * width + x) * 4;

    digest.update(pixels.subarray(start, start + 22 * 4));
  }

  return digest.digest('hex');
}

// Captured from the shipped dos-verification-v1 page at frozen.revision.
// The fresh menu offers stages 1–3. Stage 6's saved entry is covered by the
// original/controller camera tapes in tests/replays/camera.md.
for (const profile of ['cga', 'ega']) {
  test(`Stage 1 ${profile} scrolls 176 pixels across 22 street columns with Right held`, async ({
    page,
  }) => {
    const clock = replayClock();
    const advance = (ticks) => page.clock.runFor(clock.advanceBrowser(ticks));
    const canvas = await openGame(page, profile);

    // Give the page's stage the 960 × 720 the picture is sampled at (the page itself fits the
    // canvas to whatever stage the window leaves).
    await page.addStyleTag({ content: 'main { flex: none; width: 960px; height: 720px; }' });
    await expect.poll(async () => (await canvas.boundingBox()).height).toBe(720);

    await advance(117 + FROZEN_CARD_EXTRA_FRAMES);
    await page.keyboard.press('Digit4');
    await advance(108 - FROZEN_CARD_EXTRA_FRAMES);
    await page.keyboard.down('ArrowRight');

    async function check(frame) {
      const pixels = await screenshotPixels(canvas);
      const displacement = frozen.frames[0].skylineX - frame.skylineX;
      const where = `Stage 1 ${profile}, Right tick ${frame.walkTick}, street moved ${displacement}px`;

      expect(skylineDigest(pixels, frame.skylineX), `${where}, skyline x=${frame.skylineX}`).toBe(
        frozen.skyline[profile],
      );
      expect(createHash('sha256').update(pixels).digest('hex'), `${where}, screenshot`).toBe(
        frame[profile],
      );
    }

    await check(frozen.frames[0]);
    await advance(16);
    await page.keyboard.down('Enter');
    await advance(8);
    await page.keyboard.up('Enter');
    let walkTick = 24;

    for (const frame of frozen.frames.slice(1)) {
      await advance(frame.walkTick - walkTick);
      await check(frame);
      walkTick = frame.walkTick;
    }

    await page.keyboard.up('ArrowRight');
    expect(await page.pageErrors()).toEqual([]);
  });
}
