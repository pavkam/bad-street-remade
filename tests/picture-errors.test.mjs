import assert from 'node:assert/strict';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { build } from 'esbuild';
import { pngImport } from '../tools/build/png-import.mjs';
import { spriteFiles } from '../dist/units/families.js';
import artwork from '../dist/compiled-artwork.js';
import { decodeIndexedPng, encodeIndexedPng } from '../tools/build/indexed-png.mjs';
import { readPictureFolder } from '../tools/build/picture-folder.mjs';
import { shippedArtwork } from '../tools/build/shipped-artwork.mjs';

// A wrong picture file stops the build with the file's name and what is wrong with it. Each test
// damages one file of a copy of assets/graphics and builds the artwork from the copy.

const FIRST_SPRITE = `sprites/${spriteFiles[0]}.png`;

/** The shipped artwork of a copy of the pictures in which `damage` has changed the file `file`. */
async function builtWith(file, damage) {
  const root = mkdtempSync(join(tmpdir(), 'badstr-pictures-'));

  try {
    cpSync('assets/graphics', join(root, 'assets/graphics'), { recursive: true });
    symlinkSync(join(process.cwd(), 'dist'), join(root, 'dist'));
    const path = join(root, 'assets/graphics', file);

    if (damage) {
      writeFileSync(path, damage(new Uint8Array(readFileSync(path))));
    }

    return await shippedArtwork(root, spriteFiles);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const refuses = (file, damage, reason) =>
  assert.rejects(
    builtWith(file, damage),
    (error) => {
      assert.match(error.message, new RegExp(`^assets/graphics/${file.replace('.', '\\.')}: `));
      assert.match(error.message, reason);

      return true;
    },
    file,
  );

/** The same picture with another width, first pixel or transparent index, as a PNG again. */
const redrawn =
  (file, { width, height, pixel, transparent }) =>
  (bytes) => {
    const picture = decodeIndexedPng(bytes, file);
    const size = { width: width ?? picture.width, height: height ?? picture.height };
    const pixels = new Uint8Array(size.width * size.height);

    pixels.set(picture.pixels.subarray(0, Math.min(pixels.length, picture.pixels.length)));
    pixels[0] = pixel ?? pixels[0];

    return encodeIndexedPng({ ...size, pixels, palette: picture.palette, transparent });
  };

const field = (bytes, offset, value, size = 4) => {
  const copy = bytes.slice();
  const view = new DataView(copy.buffer);

  if (size === 4) {
    view.setUint32(offset, value, true);
  } else if (size === 2) {
    view.setUint16(offset, value, true);
  } else {
    copy[offset] = value;
  }

  return copy;
};

test('the undamaged copy builds, and builds the artwork the game ships', async () => {
  const built = await builtWith(FIRST_SPRITE);

  assert.equal(built.sprites.size, artwork.sprites.size);
});

test('the HUD background must cover the previous frame', async () => {
  const root = mkdtempSync(join(tmpdir(), 'badstr-hud-'));
  const folder = join(root, 'assets/graphics/hud');
  const file = join(folder, 'background.png');

  try {
    mkdirSync(folder, { recursive: true });
    writeFileSync(
      file,
      encodeIndexedPng({
        width: 1,
        height: 1,
        palette: [0],
        pixels: Uint8Array.of(0),
        transparent: 0,
      }),
    );
    await assert.rejects(
      build({
        entryPoints: [file],
        plugins: [pngImport],
        write: false,
        logLevel: 'silent',
        format: 'esm',
      }),
      /background.png: The status panel background must be opaque/,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a truncated picture file is refused with its name', () =>
  refuses(FIRST_SPRITE, (bytes) => bytes.subarray(0, 10), /Damaged PNG|Not a PNG/));

test('a file that is not a PNG is refused with its name', () =>
  refuses(FIRST_SPRITE, (bytes) => field(bytes, 0, 0, 1), /Not a PNG file/));

test('a picture whose pixels are cut short is refused with its name', () =>
  refuses(FIRST_SPRITE, (bytes) => bytes.subarray(0, bytes.length - 20), /Damaged PNG/));

test('a picture that is not an 8-bit indexed PNG is refused with its name', () =>
  // The header chunk's bit depth (byte 24) is 4 instead of 8.
  refuses(FIRST_SPRITE, (bytes) => field(bytes, 24, 4, 1), /8-bit indexed PNG/));

test('a color that is not in the palette of the file is refused with its name', () =>
  refuses(
    FIRST_SPRITE,
    (bytes) => {
      const picture = decodeIndexedPng(bytes, 'x');

      // A palette of sixteen colors cannot color a pixel of index 40 (or the transparent 255).
      picture.pixels[0] = 40;

      return encodeIndexedPng({ ...picture, palette: picture.palette.slice(0, 16) });
    },
    /A pixel is index 255, the palette has 16 colors/,
  ));

test('a picture no pose names is refused with its name', async () => {
  const root = mkdtempSync(join(tmpdir(), 'badstr-pictures-'));

  try {
    cpSync('assets/graphics', join(root, 'assets/graphics'), { recursive: true });
    symlinkSync(join(process.cwd(), 'dist'), join(root, 'dist'));
    cpSync(
      join(root, 'assets/graphics', FIRST_SPRITE),
      join(root, 'assets/graphics/sprites/stray.png'),
    );
    await assert.rejects(
      shippedArtwork(root, spriteFiles),
      /assets\/graphics\/sprites\/stray\.png: No pose names this picture/,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a picture a pose names but the folder lacks is refused with its name', async () => {
  const root = mkdtempSync(join(tmpdir(), 'badstr-pictures-'));

  try {
    cpSync('assets/graphics', join(root, 'assets/graphics'), { recursive: true });
    symlinkSync(join(process.cwd(), 'dist'), join(root, 'dist'));
    rmSync(join(root, 'assets/graphics', FIRST_SPRITE));
    await assert.rejects(
      shippedArtwork(root, spriteFiles),
      new RegExp(`assets/graphics/${FIRST_SPRITE.replace('.', '\\.')}: A pose names this picture`),
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('the full-screen pictures can be authored at a different resolution', async () => {
  const width = 640;

  for (const name of ['title', 'splash', 'scores']) {
    const file = `${name}.png`;
    const built = await builtWith(file, redrawn(file, { width, height: 400 }));

    assert.equal(built[name].height, 400);
    assert.equal(built[name].width, width);
  }
});

test('a title picture of the wrong shape is refused with its name', () =>
  refuses('title.png', redrawn('title.png', { width: 312 }), /title picture must be/));

test('a splash of the wrong shape is refused with its name', () =>
  refuses('splash.png', redrawn('splash.png', { width: 312 }), /splash picture must be/));

test('a full-screen picture cannot leak pixels from the previous screen', () =>
  refuses('title.png', redrawn('title.png', { transparent: 0 }), /must be opaque/));

test('a score backdrop of the wrong shape is refused with its name', () =>
  refuses('scores.png', redrawn('scores.png', { width: 312 }), /scores picture must be/));

test('a family picture that does not decode is refused with its name', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'badstr-family-'));

  try {
    mkdirSync(join(folder, 'hopper'));
    writeFileSync(join(folder, 'hopper/walk.png'), Uint8Array.of(1, 2, 3));
    await assert.rejects(readPictureFolder(folder), /hopper\/walk\.png: Not a PNG file/);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
