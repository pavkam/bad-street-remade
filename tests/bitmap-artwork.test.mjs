import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import {
  BUNDLED_ARTWORK,
  decodeBitmapDataUrl,
  decodeEmbeddedArtwork,
  decodeGameArtwork,
  decodeIndexedBitmap,
} from '../dist/resources.js';

const { images: ARTWORK_FILES } = JSON.parse(readFileSync('analysis/artwork.json', 'utf8'));

import { GameComponents } from './native-fixture.mjs';
import { EGA_SPRITE_COLORS } from '../dist/data/palettes.js';
import { CGA_RGB, ORIGINAL_EGA_PALETTE } from '../dist/game/rendering/video-format.js';
import { loadEmbeddedArtwork, loadRuntimeArtwork, loadRuntimeBitmaps } from './artwork.mjs';

const files = [
  ...ARTWORK_FILES.tiles,
  ...ARTWORK_FILES.sprites,
  ARTWORK_FILES.splash,
  ARTWORK_FILES.intro,
];

test('each sprite is an independent image with original dimensions and pixels', () => {
  const artwork = loadRuntimeArtwork();
  const original = readFileSync('game/brnib.dat');
  const palette = EGA_SPRITE_COLORS.map((packed) => {
    const entry = ORIGINAL_EGA_PALETTE[packed & 15];

    return CGA_RGB[(entry & 7) | ((entry >>> 1) & 8)];
  });

  assert.equal(artwork.sprites.length, 142);

  for (const [index, image] of artwork.sprites.entries()) {
    const start = original.readUInt16LE(index * 2);
    const width = original.readUInt16LE(start);
    const height = original.readUInt16LE(start + 2);
    const expected = new Uint8Array(width * height);
    let cursor = start + 6;

    for (let row = 0; row < height; row++) {
      const next = (cursor + 2 - original.readUInt16LE(cursor) + 65536) % 65536;

      cursor += 2;
      let x = 0;

      while (cursor < next) {
        const packed = original[cursor++];
        const count = packed & 15 || original[cursor++];

        expected.fill(packed >>> 4, row * width + x, row * width + x + count);
        x += count;
      }

      cursor = next;
    }

    assert.equal(image.width, width);
    assert.equal(image.height, height);
    assert.deepEqual(image.pixels, expected, `frame ${index}`);
    assert.deepEqual(image.palette, palette);
  }

  assert.equal(existsSync('assets/graphics/sprites.bmp'), false);
  assert.doesNotMatch(
    readFileSync('src/data/artwork.ts', 'utf8'),
    /rowWidths|SpriteFrameDefinition|SPRITE_FRAMES|atlas/,
  );
});

test('city patterns, real glyphs and interface marks are separated and correctly decoded', () => {
  const artwork = loadRuntimeArtwork();
  const source = readFileSync('game/brchr.bin');

  assert.equal(ARTWORK_FILES.tiles.filter((file) => file.startsWith('city/')).length, 256);
  assert.equal(ARTWORK_FILES.tiles.filter((file) => file.startsWith('glyphs/')).length, 37);
  assert.equal(ARTWORK_FILES.tiles.filter((file) => file.startsWith('interface/')).length, 39);
  assert.equal(ARTWORK_FILES.tiles[257], 'glyphs/digit-0.bmp');
  assert.equal(ARTWORK_FILES.tiles[274], 'glyphs/upper-a.bmp');
  assert.equal(existsSync('assets/graphics/font.bmp'), false);
  const game = new GameComponents();

  game.renderer.tileImages = artwork.tiles;

  for (let byte = 0; byte < source.length; byte++) {
    assert.equal(
      game.renderer.readTilePattern(
        byte < 2048 ? byte : byte - 2048,
        byte < 2048 ? 'city' : 'glyphs',
      ),
      source[byte],
      `tile row ${byte}`,
    );
  }

  const zero = artwork.tiles[257];

  assert.equal(zero.palette.length, 2);
  assert.deepEqual([...zero.pixels.slice(0, 8)], [0, 0, 1, 1, 1, 1, 0, 0]);
});

test('BMP decoding handles scanline orientation and refuses malformed files', () => {
  const original = loadRuntimeBitmaps().tiles[0];
  const expected = decodeIndexedBitmap(original);
  const topDown = original.slice();
  const view = new DataView(topDown.buffer);
  const offset = view.getUint32(10, true);
  const stride = Math.ceil(expected.width / 4) * 4;

  view.setInt32(22, -expected.height, true);

  for (let row = 0; row < expected.height; row++) {
    topDown.set(
      original.subarray(
        offset + (expected.height - row - 1) * stride,
        offset + (expected.height - row) * stride,
      ),
      offset + row * stride,
    );
  }

  assert.deepEqual(decodeIndexedBitmap(topDown), expected);

  for (const mutate of [
    (bytes) => {
      bytes[0] = 0;
    },
    (bytes) => {
      bytes[28] = 24;
    },
    (bytes) => {
      bytes[30] = 1;
    },
    (bytes) => {
      new DataView(bytes.buffer).setUint32(10, 0xffffffff, true);
    },
    (bytes) => {
      bytes[offset] = 255;
    },
  ]) {
    const damaged = original.slice();

    mutate(damaged);
    assert.throws(() => decodeIndexedBitmap(damaged), /bitmap|Bitmap/);
  }

  assert.throws(() => decodeIndexedBitmap(original.subarray(0, 10)), /Truncated/);
  assert.throws(() => decodeIndexedBitmap(original.subarray(0, original.length - 1)), /bitmap/);
  assert.throws(() => decodeBitmapDataUrl('assets/font.bin'), /embedded BMP/);
  const bitmaps = loadRuntimeBitmaps();
  const splitPair = bitmaps.tiles[0].slice();

  splitPair[offset + 1] = splitPair[offset] === 0 ? 1 : 0;
  assert.throws(
    () => decodeGameArtwork({ ...bitmaps, tiles: [splitPair, ...bitmaps.tiles.slice(1)] }),
    /horizontal pairs/,
  );
  assert.throws(
    () => decodeGameArtwork({ ...loadRuntimeBitmaps(), tiles: [] }),
    /missing an image/,
  );
});

test('every individual image is embedded and no atlas or bank is reconstructed', () => {
  assert.deepEqual(BUNDLED_ARTWORK, loadEmbeddedArtwork());
  assert.deepEqual(decodeEmbeddedArtwork(loadEmbeddedArtwork()), loadRuntimeArtwork());
  const bundle = readFileSync('dist/browser-bundle.js', 'utf8');
  const metadata = JSON.parse(readFileSync('.analysis/browser-bundle-inputs.json', 'utf8'));

  for (const file of files) {
    const path = `assets/graphics/${file}`;

    assert.ok(metadata.inputs[path], path);
    assert.ok(bundle.includes(`data:image/bmp;base64,${readFileSync(path).toString('base64')}`));
  }

  assert.equal(files.length, 476);
  assert.equal(existsSync('dist/assets'), false);
  assert.doesNotMatch(readFileSync('src/game.ts', 'utf8'), /\bfetch\s*\(/);
  assert.doesNotMatch(
    readFileSync('src/resources.ts', 'utf8'),
    /spriteRows|fontTiles|SPRITE_FRAMES|rowWidths/,
  );
});

test('a sprite bitmap is painted directly, including transparency, scaling and mirroring', () => {
  const game = new GameComponents();

  Object.assign(game.renderer, { clipLeft: 0, clipRight: 160, clipTop: 0, clipBottom: 200 });
  const image = {
    width: 2,
    height: 2,
    pixels: new Uint8Array([1, 2, 0, 3]),
    palette: [0, 1, 2, 3],
  };
  const rows = [];
  const placement = { x: 12, y: 50, mirrored: false, rowCount: 2 };

  game.spriteRenderer.paintSprite(image, placement, (spans, layout) =>
    rows.push({ spans, layout }),
  );
  assert.deepEqual(rows[0], {
    spans: [
      { leftPixel: 2, rightPixel: 4, paletteIndex: 2 },
      { leftPixel: 0, rightPixel: 2, paletteIndex: 1 },
    ],
    layout: { bottomLine: 199, rowCount: 2 },
  });
  assert.deepEqual(rows[1].spans, [{ leftPixel: 2, rightPixel: 4, paletteIndex: 3 }]);
  const mirrored = [];

  game.spriteRenderer.paintSprite(image, { ...placement, mirrored: true }, (spans) =>
    mirrored.push(spans),
  );
  assert.deepEqual(mirrored[1], [{ leftPixel: 0, rightPixel: 2, paletteIndex: 3 }]);
  const bitmaps = loadRuntimeBitmaps();
  const changed = bitmaps.sprites[0].slice();
  const offset = new DataView(changed.buffer).getUint32(10, true);

  changed[offset] = changed[offset] === 0 ? 12 : 0;
  const edited = decodeGameArtwork({ ...bitmaps, sprites: [changed, ...bitmaps.sprites.slice(1)] });

  assert.notDeepEqual(edited.sprites[0].pixels, loadRuntimeArtwork().sprites[0].pixels);
});

test('animation selection updates image IDs without packed entity tile caches', () => {
  const game = new GameComponents();

  game.entities.items.forEach((actor) => {
    actor.role = 255;
  });
  const actor = game.entities.items[0];

  Object.assign(actor, { role: 0, framePhase: 0, frameSelector: 2 });
  game.frames.updateEntitySpriteFrames();
  assert.equal(actor.renderedFrame, 2);
  actor.framePhase = 1;
  actor.frameSelector = 3;
  game.frames.updateEntitySpriteFrames();
  assert.equal(actor.renderedFrame, 2);
  actor.framePhase = 0;
  actor.frameSelector = 90;
  game.frames.updateEntitySpriteFrames();
  assert.equal(actor.renderedFrame, 46);
  assert.equal('copyEntityFrameTilesForward' in game.frames, false);
});
