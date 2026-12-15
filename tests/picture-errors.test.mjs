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
import { spriteFiles } from '../dist/game/actors/sheets.js';
import { decodeIndexedBitmap, decodeSpritePicture } from '../tools/bitmap.mjs';
import { readPictureFolder } from '../tools/picture-folder.mjs';
import { shippedArtwork } from '../tools/shipped-artwork.mjs';

// A wrong picture file stops the build with the file's name and what is wrong with it. Each test
// damages one file of a copy of assets/graphics and builds the artwork from the copy.

const FIRST_SPRITE = `sprites/${spriteFiles[0]}`;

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

const WIDTH = 18;
const COMPRESSION = 30;
const PALETTE = 54;

test('the undamaged copy builds, and builds the artwork the game ships', async () => {
  const built = await builtWith(FIRST_SPRITE);

  assert.equal(Object.keys(built.sprites).length, 121);
  assert.equal(built.glyphs.length, 47);
});

test('a truncated picture file is refused with its name', () =>
  refuses(FIRST_SPRITE, (bytes) => bytes.subarray(0, 10), /Truncated bitmap header/));

test('a file that is not an indexed uncompressed bitmap is refused with its name', () =>
  refuses(FIRST_SPRITE, (bytes) => field(bytes, COMPRESSION, 1), /Unsupported or damaged/));

test('a bitmap that is not a bitmap at all is refused with its name', () =>
  refuses(FIRST_SPRITE, (bytes) => field(bytes, 0, 0, 1), /Unsupported or damaged/));

test('a bitmap whose rows run past the end of the file is refused with its name', () =>
  refuses(FIRST_SPRITE, (bytes) => bytes.subarray(0, bytes.length - 1), /Unsupported or damaged/));

test('a pixel that names a colour the palette does not have is refused with its name', () =>
  refuses(
    FIRST_SPRITE,
    (bytes) => field(bytes, new DataView(bytes.buffer).getUint32(10, true), 255, 1),
    /missing palette color/,
  ));

test('a sprite picture with a palette of the wrong size is refused with its name', () =>
  refuses(
    'sprites/blank.bmp',
    (bytes) => {
      const bitmap = decodeIndexedBitmap(bytes, 'x');

      // Keep the file valid but claim only two colours.
      return field(bytes, 46, bitmap.palette.length - 1);
    },
    /palette colours/,
  ));

test('a picture no pose names is refused with its name', async () => {
  const root = mkdtempSync(join(tmpdir(), 'badstr-pictures-'));

  try {
    cpSync('assets/graphics', join(root, 'assets/graphics'), { recursive: true });
    symlinkSync(join(process.cwd(), 'dist'), join(root, 'dist'));
    cpSync(
      join(root, 'assets/graphics', FIRST_SPRITE),
      join(root, 'assets/graphics/sprites/stray.bmp'),
    );
    await assert.rejects(
      shippedArtwork(root, spriteFiles),
      /assets\/graphics\/sprites\/stray\.bmp: No pose names this picture/,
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

test('a font sheet of the wrong size is refused with its name', () =>
  refuses('font.bmp', (bytes) => field(bytes, WIDTH, 8), /font sheet must be/));

test('a title picture of the wrong size is refused with its name', () =>
  refuses('title-cga.bmp', (bytes) => field(bytes, WIDTH, 8), /title picture must be/));

test('a title picture with a colour outside the profile palette is refused with its name', () =>
  refuses('title-ega.bmp', (bytes) => field(bytes, PALETTE, 0x010203), /outside the ega palette/));

test('a splash of the wrong size is refused with its name', () =>
  refuses('splash.bmp', (bytes) => field(bytes, WIDTH, 8), /splash must be/));

test('a splash that is not monochrome is refused with its name', () =>
  refuses(
    'splash.bmp',
    (bytes) => {
      // A third colour in the palette, and a pixel that uses it.
      const offset = new DataView(bytes.buffer).getUint32(10, true);
      const grown = new Uint8Array(bytes.length + 4);

      grown.set(bytes.subarray(0, offset));
      grown.set(bytes.subarray(offset), offset + 4);

      return field(
        field(field(field(grown, 2, grown.length), 10, offset + 4), 46, 3),
        offset + 4,
        2,
        1,
      );
    },
    /Splash artwork must be monochrome/,
  ));

test('a family picture that does not decode is refused with its name', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'badstr-family-'));

  try {
    mkdirSync(join(folder, 'hopper'));
    writeFileSync(join(folder, 'hopper/walk.bmp'), Uint8Array.of(1, 2, 3));
    await assert.rejects(readPictureFolder(folder), /hopper\/walk\.bmp: Truncated bitmap header/);
    assert.throws(
      () => decodeSpritePicture(readFileSync('assets/graphics/font.bmp'), 'font.bmp'),
      /font\.bmp: A sprite picture has 16 palette colours, this one has 2/,
    );
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
