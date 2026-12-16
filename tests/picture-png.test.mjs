import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { PNG } from 'pngjs';
import { EGA_RGB } from '../dist/game/rendering/video-format.js';
import { EGA_SPRITE_INKS } from '../dist/game/rendering/raster/sprite-colours.js';
import { checkFamilies } from '../dist/game/actors/family-checks.js';
import { FAMILIES } from '../dist/game/actors/families.js';
import { makeStomper } from '../dist/examples/stomper/stomper.js';
import { SPRITE_PALETTE_RGB } from '../tools/bitmap.mjs';
import { readPictureFolder } from '../tools/picture-folder.mjs';
import { readSoundFolder } from '../tools/sound-folder.mjs';

/** A PNG of the given colours (0xRRGGBB, or null for transparent), width by rows of them. */
function png(width, colours) {
  const image = new PNG({ width, height: colours.length / width });

  colours.forEach((rgb, at) => {
    image.data.set(
      rgb === null ? [0, 0, 0, 0] : [rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255],
      at * 4,
    );
  });

  return PNG.sync.write(image);
}

async function folderWith(files) {
  const directory = await mkdtemp(join(tmpdir(), 'badstr-png-'));

  await mkdir(join(directory, 'thing'));

  for (const [name, bytes] of Object.entries(files)) {
    await writeFile(join(directory, 'thing', name), bytes);
  }

  return directory;
}

test('a PNG in the sixteen colours is the picture of its name, transparency is index 0', async () => {
  const directory = await folderWith({
    'stand.png': png(2, [
      null,
      SPRITE_PALETTE_RGB[4],
      SPRITE_PALETTE_RGB[14],
      SPRITE_PALETTE_RGB[1],
    ]),
  });
  const { 'thing/stand.bmp': stand } = await readPictureFolder(directory);

  assert.deepEqual([stand.width, stand.height], [2, 2]);
  assert.deepEqual([...stand.pixels], [0, 4, 14, 1]);
});

test('a PNG pixel is drawn in the colour it has: its index shows the ink of that colour', async () => {
  const colours = [...new Set(SPRITE_PALETTE_RGB)];
  const directory = await folderWith({ 'stand.png': png(colours.length, colours) });
  const { 'thing/stand.bmp': stand } = await readPictureFolder(directory);

  assert.deepEqual(
    [...stand.pixels].map((index) => EGA_RGB[EGA_SPRITE_INKS[index]]),
    colours,
  );
});

test('a colour that is not one of the sixteen stops with the file, the pixel and the colour', async () => {
  const directory = await folderWith({ 'stand.png': png(2, [null, 0x123456]) });

  await assert.rejects(
    readPictureFolder(directory),
    /stand\.png: The pixel at column 1, row 0 is #123456, which is not one of the sixteen sprite colours/,
  );
});

test('a picture drawn as both a .bmp and a .png is an error', async () => {
  const directory = await folderWith({
    'stand.png': png(1, [SPRITE_PALETTE_RGB[4]]),
    'stand.bmp': new Uint8Array(0),
  });

  await assert.rejects(readPictureFolder(directory), /stand\.bmp is there twice/);
});

test('a picture wider than the variant of its kind is an error naming it, its size and the limit', async () => {
  const pictures = await readPictureFolder('examples/stomper/pictures');
  const stomper = makeStomper(pictures, await readSoundFolder('examples/stomper/sounds'));
  const wide = { ...pictures['stomper/stand.bmp'], width: 40, pixels: new Uint8Array(40 * 38) };
  const tooWide = makeStomper(
    { ...pictures, 'stomper/stand.bmp': wide },
    await readSoundFolder('examples/stomper/sounds'),
  );

  assert.doesNotThrow(() => checkFamilies([...FAMILIES, stomper]));
  assert.throws(
    () => checkFamilies([...FAMILIES, tooWide]),
    /stomper\/stand\.bmp \(pose Stand\) is 80 units wide, but the artwork variant of its kind holds 48/,
  );
});
