// Record docs/streets.webp: the opening two seconds of every shipped street, in the order of the
// menu, at the 4:3 shape of the screen. Build first, then run from the repository root:
//   node tools/streets-webp.mjs [output.webp]
// It needs ImageMagick (magick) and libwebp (img2webp).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { PNG } from 'pngjs';
import artwork from '../dist/compiled-artwork.js';
import fontUrl from '../dist/compiled-font.js';
import { game as createGame } from '../dist/game/game.js';
import { cosmeticRandom } from '../dist/playfield/chatter.js';
import { canvasFont } from '../dist/rendering/canvas-font.js';
import { SHIPPED_ROUTE } from '../dist/streets/shipped-streets.js';
import { StopRun } from '../dist/testing/stop-run.js';
import { testHost } from '../dist/testing/test-host.js';

/** Two seconds of game updates, shown as this many pictures of this many milliseconds. */
const UPDATES = 36;
const PICTURES = 25;
const PICTURE_MS = 80;
const SIZE = '320x240!';

if (!GlobalFonts.register(Buffer.from(fontUrl.split(',')[1], 'base64'), 'Press Start 2P')) {
  throw new Error('Cannot load Press Start 2P');
}

const font = canvasFont(createCanvas(1, 1).getContext('2d'));

/** What the player does in an opening: the update at which each key goes down or comes up. */
const PLAY = new Map([
  [3, [['press', 'ArrowRight']]],
  [14, [['press', 'Enter']]],
  [30, [['release', 'Enter']]],
  [33, [['release', 'ArrowRight']]],
]);

/** The pictures of one stage, update by update, from a fresh game with a short scripted fight. */
async function opening(streetIndex, stageNumber) {
  const pictures = [];
  let latest;

  const host = testHost({
    randomInteger: cosmeticRandom(1),
    presentationBudget: Number.MAX_SAFE_INTEGER,
    onPicture(picture) {
      latest = picture;
    },
    onBoundary(boundary, game) {
      if (boundary === 'menu.ready') {
        game.keyboard.press('Enter', '\r');
        game.keyboard.release('Enter');
      }

      if (boundary === 'stage.setup') {
        game.session.active.streetIndex = streetIndex;
        game.session.active.stageNumber = stageNumber;
      }

      if (boundary !== 'stage.frame.after') {
        return false;
      }

      const { width, height, pixels } = latest;

      pictures.push({ width, height, pixels: new Uint8Array(pixels.slice().buffer) });

      for (const [action, key] of PLAY.get(pictures.length) ?? []) {
        game.keyboard[action](key);
      }

      return pictures.length === UPDATES;
    },
  });

  try {
    await createGame({ artwork, font, ...host }).run();
  } catch (error) {
    if (!(error instanceof StopRun)) {
      throw error;
    }
  }

  return pictures;
}

const folder = mkdtempSync(join(tmpdir(), 'streets-webp-'));
const frames = [];

// The menu counts the streets by their place on the route.
for (const [place, street] of SHIPPED_ROUTE.entries()) {
  const pictures = await opening(street, place + 1);

  for (let index = 0; index < PICTURES; index++) {
    const { width, height, pixels } = pictures[Math.floor((index * UPDATES) / PICTURES)];
    const png = new PNG({ width, height });
    const file = join(folder, `${String(frames.length).padStart(4, '0')}.png`);

    png.data.set(pixels);
    writeFileSync(file, PNG.sync.write(png));
    frames.push(file);
  }
}

execFileSync('magick', ['mogrify', '-filter', 'point', '-resize', SIZE, ...frames]);
const output = process.argv[2] ?? 'docs/streets.webp';

execFileSync('img2webp', [
  '-loop',
  '0',
  '-lossless',
  '-d',
  String(PICTURE_MS),
  ...frames,
  '-o',
  output,
]);
rmSync(folder, { recursive: true });
console.log(`Wrote ${output}: ${String(frames.length)} pictures`);
