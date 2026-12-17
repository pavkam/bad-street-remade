import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { decodePicture } from '../dist/rendering/presenter.js';
import { colourOf, drawSprite, HOLE } from '../dist/rendering/drawing.js';
import { checkFamilies } from '../dist/actors/family-checks.js';
import { FAMILIES } from '../dist/actors/families.js';
import { stomper } from '../dist/examples/stomper/stomper.js';
import { encodeIndexedPng } from '../tools/build/indexed-png.mjs';
import { readPictureFolder } from '../tools/build/picture-folder.mjs';
import { readSoundFolder } from '../tools/build/sound-folder.mjs';

/** The number that draws nothing in these test pictures. */
const TRANSPARENT_INDEX = 255;
// 256 colours, each different: the number n is the colour 0x0n0n0n... spread over the channels.
const palette = Array.from({ length: 256 }, (_, n) => n * 0x010203);

/** A PNG of the given numbers, `width` to a row, with `colours` as its palette. */
function png(width, pixels, colours = palette) {
  return encodeIndexedPng({
    width,
    height: pixels.length / width,
    pixels: Uint8Array.from(pixels),
    palette: colours,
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

test('a family picture is the PNG of its name: a pixel is the colour it is drawn in', async () => {
  const directory = await folderWith({ 'stand.png': png(2, [TRANSPARENT_INDEX, 2, 7, 1]) });
  const { 'thing/stand': stand } = await readPictureFolder(directory);

  assert.deepEqual([stand.width, stand.height], [2, 2]);
  assert.deepEqual(
    [...stand.pixels],
    [HOLE, colourOf(palette[2]), colourOf(palette[7]), colourOf(palette[1])],
  );
});

test('a colour that is not in the palette of the file stops with the file and the pixel', async () => {
  const directory = await folderWith({
    'stand.png': png(2, [TRANSPARENT_INDEX, 40], palette.slice(0, 16)),
  });

  await assert.rejects(
    readPictureFolder(directory),
    /stand\.png: .*index 255, the palette has 16 colours/,
  );
});

test('a picture may draw with any of the 256 colours and the screen shows that colour', async () => {
  const colour = 40;
  const directory = await folderWith({ 'stand.png': png(2, [colour, colour, colour, colour]) });
  const { 'thing/stand': stand } = await readPictureFolder(directory);
  const picture = { width: 320, height: 200, pixels: new Uint32Array(320 * 200) };

  drawSprite(picture, stand, {
    left: 0,
    top: 0,
    mirrored: false,
    linesPerRow: 2,
    artScale: 1,
  });

  const shown = picture.pixels.findIndex((pixel) => pixel !== 0);
  const { pixels } = decodePicture(picture);
  const rgb = [...pixels.subarray(shown * 4, shown * 4 + 3)];

  assert.equal(picture.pixels[shown], colourOf(palette[colour]));
  assert.deepEqual(rgb, [
    (palette[colour] >> 16) & 255,
    (palette[colour] >> 8) & 255,
    palette[colour] & 255,
  ]);
});

test('a picture brings its own colours: the same number shows what its file names', async () => {
  const renumbered = [...palette];

  [renumbered[2], renumbered[3]] = [renumbered[3], renumbered[2]];

  const directory = await folderWith({ 'stand.png': png(2, [1, 2], renumbered) });
  const { 'thing/stand': stand } = await readPictureFolder(directory);

  assert.deepEqual([...stand.pixels], [colourOf(palette[1]), colourOf(palette[3])]);
});

test('a bitmap in a picture folder is refused: pictures are PNGs', async () => {
  const directory = await folderWith({ 'stand.bmp': new Uint8Array(0) });

  await assert.rejects(readPictureFolder(directory), /stand\.bmp: A picture is an indexed PNG/);
});

test('a picture wider than the variant of its kind is an error naming it, its size and the limit', async () => {
  const pictures = await readPictureFolder('examples/stomper/pictures');
  const sounds = await readSoundFolder('examples/stomper/sounds');
  const own = stomper.family(pictures, sounds);
  const wide = { ...pictures['stomper/stand'], width: 40, pixels: new Uint32Array(40 * 38) };
  const tooWide = stomper.family({ ...pictures, 'stomper/stand': wide }, sounds);

  assert.doesNotThrow(() => checkFamilies([...FAMILIES, own]));
  assert.throws(
    () => checkFamilies([...FAMILIES, tooWide]),
    /stomper\/stand \(pose Stand\) is 80 units wide, but the size of its kind holds 48/,
  );
});
