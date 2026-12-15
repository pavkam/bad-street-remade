import { EntityKind } from '../dist/game/entities/kinds.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import {
  BUNDLED_ARTWORK,
  decodeBitmapDataUrl,
  decodeGameArtwork,
  decodeIndexedBitmap,
} from '../dist/resources.js';

import { createHash } from 'node:crypto';

import { GameComponents } from '../dist/game/components.js';
import { FONT_GLYPH_COUNT, GlyphTile } from '../dist/game/ui/font.js';
import { EGA_SPRITE_INKS } from '../dist/game/rendering/raster/sprite-colours.js';
import { CGA_RGB } from '../dist/game/rendering/video-format.js';
import { ORIGINAL_EGA_PALETTE } from './adapters/ega-registers.mjs';
import {
  embeddedBitmapFile,
  inPoseOrder,
  loadRuntimeArtwork,
  loadRuntimeBitmaps,
} from './adapters/artwork.mjs';
import { actorPoses, spriteFiles } from '../dist/game/actors/sheets.js';

test('each sprite is an independent image with original dimensions and pixels', () => {
  const artwork = loadRuntimeArtwork();
  const frames = createHash('sha256');
  const palette = EGA_SPRITE_INKS.map((ink) => {
    const entry = ORIGINAL_EGA_PALETTE[ink];

    return CGA_RGB[(entry & 7) | ((entry >>> 1) & 8)];
  });

  // 142 poses share 121 pictures: poses that look alike name one file.
  assert.equal(artwork.sprites.size, 121);
  assert.equal(inPoseOrder(artwork.sprites).length, 142);

  // Dimensions and decoded pixels from the archived RLE bank, in content order.
  for (const image of inPoseOrder(artwork.sprites)) {
    frames.update(`${image.width}x${image.height}\n`).update(image.pixels);
    assert.deepEqual(image.palette, palette);
  }

  assert.equal(
    frames.digest('hex'),
    '7e3595b4610bd6f42bc1b396ef95a66aae67d59b525956688e8d0c34634fbf92',
  );
  assert.equal(existsSync('assets/graphics/sprites.bmp'), false);

  for (const file of ['src/game/actors/sheets.ts', 'src/game/entities/artwork-rules.ts']) {
    assert.doesNotMatch(
      readFileSync(file, 'utf8'),
      /rowWidths|SpriteFrameDefinition|SPRITE_FRAMES|atlas/,
    );
  }
});

test('glyph and interface artwork matches the original character rows', () => {
  const artwork = loadRuntimeArtwork();

  assert.equal(existsSync('assets/graphics/city'), false);
  assert.equal(existsSync('assets/graphics/glyphs'), false);
  assert.equal(existsSync('assets/graphics/interface'), false);
  assert.equal(BUNDLED_ARTWORK.font, embeddedBitmapFile('font.bmp'));
  assert.equal(artwork.glyphs.length, FONT_GLYPH_COUNT);
  const game = new GameComponents();

  game.renderer.glyphs = artwork.glyphs;

  const rows = Uint8Array.from({ length: FONT_GLYPH_COUNT * 8 }, (_, i) =>
    game.renderer.readGlyphRow(Math.floor(i / 8), i % 8),
  );

  // The sheet holds the first 47 of the 76 individual glyph bitmaps this font replaced. This is
  // the hash of exactly those rows, computed from the old files at commit 4f4d045. The other 29
  // were fragments of a large title logo (tile codes 47 to 73) and two blanks that no text,
  // HUD, score, high-score name or stage digit can select.
  assert.equal(
    createHash('sha256').update(rows).digest('hex'),
    '248d7ce6b66315fbb94d072673c4c9bdaa786e480f35a1b5d9a409d6c14e5889',
  );

  const zero = artwork.glyphs[GlyphTile.digitZero];

  assert.equal(zero.palette.length, 2);
  assert.deepEqual([...zero.pixels.slice(0, 8)], [0, 0, 1, 1, 1, 1, 0, 0]);
});

test('BMP decoding handles scanline orientation and refuses malformed files', () => {
  const original = loadRuntimeBitmaps().font;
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

  assert.throws(
    () => decodeGameArtwork({ ...bitmaps, font: inPoseOrder(bitmaps.sprites)[0] }),
    /Font sheet dimensions\/palette differ/,
  );
  assert.throws(
    () => decodeGameArtwork({ ...loadRuntimeBitmaps(), sprites: {} }),
    /missing an image/,
  );
});

test('every individual image is embedded and no atlas or bank is reconstructed', () => {
  const files = readdirSync('assets/graphics', { recursive: true }).filter((file) =>
    file.endsWith('.bmp'),
  );
  const bundle = readFileSync('dist/browser-bundle.js', 'utf8');
  const sources = [
    BUNDLED_ARTWORK.font,
    ...Object.values(BUNDLED_ARTWORK.sprites),
    BUNDLED_ARTWORK.splash,
    ...Object.values(BUNDLED_ARTWORK.title),
  ];

  assert.deepEqual(sources.sort(), files.map(embeddedBitmapFile).sort());

  for (const image of sources) {
    assert.ok(bundle.includes(image), 'page bundle embeds each bitmap');
  }

  assert.equal(files.length, 125);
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
  const [firstName] = spriteFiles;
  const changed = bitmaps.sprites[firstName].slice();
  const offset = new DataView(changed.buffer).getUint32(10, true);

  changed[offset] = changed[offset] === 0 ? 12 : 0;
  const edited = decodeGameArtwork({
    ...bitmaps,
    sprites: { ...bitmaps.sprites, [firstName]: changed },
  });

  assert.notDeepEqual(
    edited.sprites.get(firstName).pixels,
    loadRuntimeArtwork().sprites.get(firstName).pixels,
  );
});

test('animation selection updates image IDs without packed entity tile caches', () => {
  const game = new GameComponents();

  game.entities.items.forEach((actor) => {
    actor.role = 255;
  });
  const actor = game.entities.items[0];

  const [, , second, third] = Object.values(actorPoses[EntityKind.Player].poses);
  const { CurledForward } = actorPoses[EntityKind.Mafioso].poses;

  Object.assign(actor, { role: 0, framePhase: 0, selectedPose: second });
  game.frames.updateEntitySpriteFrames();
  assert.equal(actor.shownPose, second);
  actor.framePhase = 1;
  actor.selectedPose = third;
  game.frames.updateEntitySpriteFrames();
  assert.equal(actor.shownPose, second);
  actor.framePhase = 0;
  actor.selectedPose = CurledForward;
  game.frames.updateEntitySpriteFrames();
  assert.equal(actor.shownPose, CurledForward);
  assert.equal('copyEntityFrameTilesForward' in game.frames, false);
});

test('an edited title palette uses the actual displayed colors in each graphics mode', () => {
  const bitmaps = loadRuntimeBitmaps();

  for (const profile of ['cga', 'ega']) {
    const title = bitmaps.title[profile].slice();
    const view = new DataView(title.buffer, title.byteOffset, title.byteLength);
    const paletteOffset = 14 + view.getUint32(14, true);
    const nextInk = view.getUint32(paletteOffset + 4, true);

    view.setUint32(paletteOffset, nextInk, true);
    const indices = decodeIndexedBitmap(title).pixels;
    const first = indices.indexOf(0);

    assert.ok(first >= 0);
    const sources = { ...bitmaps, title: { ...bitmaps.title, [profile]: title } };

    assert.equal(decodeGameArtwork(sources).title[profile].pixels[first], 1);
    view.setUint32(paletteOffset, 0x010203, true);
    assert.throws(() => decodeGameArtwork(sources), /outside the .* palette/);
  }
});
