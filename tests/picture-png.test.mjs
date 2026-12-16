import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { decodeVideoFrame } from '../dist/game/rendering/display.js';
import { drawSpans } from '../dist/game/rendering/raster/sprite-spans.js';
import { checkFamilies } from '../dist/game/actors/family-checks.js';
import { FAMILIES } from '../dist/game/actors/families.js';
import { makeStomper } from '../dist/examples/stomper/stomper.js';
import { gamePalette, TRANSPARENT_INDEX } from '../tools/game-palette.mjs';
import { encodeIndexedPng } from '../tools/indexed-png.mjs';
import { readPictureFolder } from '../tools/picture-folder.mjs';
import { readSoundFolder } from '../tools/sound-folder.mjs';

const palette = await gamePalette(process.cwd());

/** A PNG of the given palette indices, `width` to a row, with the game's palette. */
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
  assert.deepEqual([...stand.pixels], [TRANSPARENT_INDEX, 2, 7, 1]);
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
  const game = new GameComponents();
  const surface = new Uint8Array(320 * 200);
  const clip = { left: 0, right: 160, top: 0, bottom: 200 };

  game.spriteRenderer.paintSprite(
    stand,
    { x: 12, y: 50, mirrored: false, rowCount: 2 },
    (spans, layout) => drawSpans(surface, spans, layout),
    clip,
  );

  const shown = surface.findIndex((pixel) => pixel !== 0);
  const { pixels } = decodeVideoFrame(surface, 'picture');
  const rgb = [...pixels.subarray(shown * 4, shown * 4 + 3)];

  assert.equal(surface[shown], colour);
  assert.deepEqual(rgb, [
    (palette[colour] >> 16) & 255,
    (palette[colour] >> 8) & 255,
    palette[colour] & 255,
  ]);
});

test('a picture saved with another palette is refused with the first pixel that is wrong', async () => {
  const renumbered = [...palette];

  [renumbered[2], renumbered[3]] = [renumbered[3], renumbered[2]];

  const directory = await folderWith({ 'stand.png': png(2, [1, 2], renumbered) });

  await assert.rejects(
    readPictureFolder(directory),
    /stand\.png: The pixel at column 1, row 0 is index 2, whose colour in the file is #00aaaa but the game's is #aa0000/,
  );
});

test('a bitmap in a picture folder is refused: pictures are PNGs', async () => {
  const directory = await folderWith({ 'stand.bmp': new Uint8Array(0) });

  await assert.rejects(readPictureFolder(directory), /stand\.bmp: A picture is an indexed PNG/);
});

test('a picture wider than the variant of its kind is an error naming it, its size and the limit', async () => {
  const pictures = await readPictureFolder('examples/stomper/pictures');
  const sounds = await readSoundFolder('examples/stomper/sounds');
  const stomper = makeStomper(pictures, sounds);
  const wide = { ...pictures['stomper/stand'], width: 40, pixels: new Uint8Array(40 * 38) };
  const tooWide = makeStomper({ ...pictures, 'stomper/stand': wide }, sounds);

  assert.doesNotThrow(() => checkFamilies([...FAMILIES, stomper]));
  assert.throws(
    () => checkFamilies([...FAMILIES, tooWide]),
    /stomper\/stand \(pose Stand\) is 80 units wide, but the artwork variant of its kind holds 48/,
  );
});
