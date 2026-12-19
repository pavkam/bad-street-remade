import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { colorOf, SCREEN_COLORS } from '../dist/rendering/color.js';
import { surface } from '../dist/rendering/surface.js';
import { checkFamilies } from '../dist/units/family-checks.js';
import { FAMILIES } from '../dist/units/families.js';
import { enemy } from '../dist/units/declaration.js';
import { stomper } from '../dist/examples/stomper/stomper.js';
import { encodeIndexedPng } from '../tools/build/indexed-png.mjs';
import { readPictureFolder } from '../tools/build/picture-folder.mjs';

/** The number that draws nothing in these test pictures. */
const TRANSPARENT_INDEX = 255;
// 256 colors, each different: the number n is the color 0x0n0n0n... spread over the channels.
const palette = Array.from({ length: 256 }, (_, n) => n * 0x010203);

/** A PNG of the given numbers, `width` to a row, with `colors` as its palette. */
function png(width, pixels, colors = palette) {
  return encodeIndexedPng({
    width,
    height: pixels.length / width,
    pixels: Uint8Array.from(pixels),
    palette: colors,
    transparent: TRANSPARENT_INDEX,
  });
}

async function folderWith(files) {
  const directory = await mkdtemp(join(tmpdir(), 'badstr-png-'));

  await mkdir(join(directory, 'thing'));

  for (const [name, bytes] of Object.entries(files)) {
    await writeFile(join(directory, 'thing', name), bytes);
  }

  return directory;
}

test('a family picture is the PNG of its name: a pixel is the color it is drawn in', async () => {
  const directory = await folderWith({ 'stand.png': png(2, [TRANSPARENT_INDEX, 2, 7, 1]) });
  const { 'thing/stand': stand } = await readPictureFolder(directory);

  assert.deepEqual([stand.width, stand.height], [2, 2]);
  assert.deepEqual(
    [...stand.pixels],
    [SCREEN_COLORS.Transparent, colorOf(palette[2]), colorOf(palette[7]), colorOf(palette[1])],
  );
});

test('a color that is not in the palette of the file stops with the file and the pixel', async () => {
  const directory = await folderWith({
    'stand.png': png(2, [TRANSPARENT_INDEX, 40], palette.slice(0, 16)),
  });

  await assert.rejects(
    readPictureFolder(directory),
    /stand\.png: .*index 255, the palette has 16 colors/,
  );
});

test('a picture may draw with any of the 256 colors and the screen shows that color', async () => {
  const color = 40;
  const directory = await folderWith({ 'stand.png': png(2, [color, color, color, color]) });
  const { 'thing/stand': stand } = await readPictureFolder(directory);
  const picture = surface({ width: 4, height: 4 });

  picture.draw(0, 0, stand, { height: 100 });

  const shown = 0;
  const pixels = picture.rgbaBytes();
  const rgb = [...pixels.subarray(shown * 4, shown * 4 + 3)];

  assert.equal(picture.pixels[shown], colorOf(palette[color]));
  assert.deepEqual(rgb, [
    (palette[color] >> 16) & 255,
    (palette[color] >> 8) & 255,
    palette[color] & 255,
  ]);
});

test('a picture brings its own colors: the same number shows what its file names', async () => {
  const renumbered = [...palette];

  [renumbered[2], renumbered[3]] = [renumbered[3], renumbered[2]];

  const directory = await folderWith({ 'stand.png': png(2, [1, 2], renumbered) });
  const { 'thing/stand': stand } = await readPictureFolder(directory);

  assert.deepEqual([...stand.pixels], [colorOf(palette[1]), colorOf(palette[3])]);
});

test('a bitmap in a picture folder is refused: pictures are PNGs', async () => {
  const directory = await folderWith({ 'stand.bmp': new Uint8Array(0) });

  await assert.rejects(readPictureFolder(directory), /stand\.bmp: A picture is an indexed PNG/);
});

test('a picture wider than the variant of its kind is an error naming it, its size and the limit', async () => {
  const pictures = await readPictureFolder('examples/stomper/pictures');
  const own = stomper;
  const wide = { ...pictures['stomper/stand'], width: 40, pixels: new Uint32Array(40 * 38) };
  const tooWide = enemy({
    name: stomper.name,
    pictures: { ...pictures, 'stomper/stand': wide },
    poses: { Stand: {}, Walk: {}, Stomp: {}, Hurt: {}, Down: {} },
    fighter: { stand: 'Stand', hurt: 'Hurt', fallen: 'Down' },
    enters: { right: {} },
    unit: () => stomper.kinds.stomper.unit,
  });

  assert.doesNotThrow(() => checkFamilies([...FAMILIES, own]));
  assert.throws(
    () => checkFamilies([...FAMILIES, tooWide]),
    /stomper\/stand \(pose Stand\) is 80 units wide, but the size of its kind holds 48/,
  );
});
