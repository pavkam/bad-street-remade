import { EntityKind } from '../dist/game/entities/kinds.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { BUNDLED_ARTWORK } from '../dist/resources.js';
import { decodeIndexedPng } from '../tools/build/indexed-png.mjs';

import { createHash } from 'node:crypto';

import { GameComponents } from '../dist/game/components.js';
import { FONT_GLYPH_COUNT, GlyphTile } from '../dist/game/ui/font.js';
import { LEGACY_SPRITE_INKS } from './adapters/legacy-sprites.mjs';
import { ORIGINAL_EGA_PALETTE, RGBI_RGB } from './adapters/ega-registers.mjs';
import { bitmapFile, inPoseOrder, loadRuntimeArtwork } from './adapters/artwork.mjs';
import { actorPoses, sharedSheets } from '../dist/game/actors/sheets.js';
import { RECORDED_SPRITE_FILES } from './adapters/recorded/pose-numbers.mjs';

test('each sprite is an independent image with original dimensions and pixels', () => {
  const artwork = loadRuntimeArtwork();
  const frames = createHash('sha256');
  const palette = LEGACY_SPRITE_INKS.map((ink) => {
    const entry = ORIGINAL_EGA_PALETTE[ink];

    return RGBI_RGB[(entry & 7) | ((entry >>> 1) & 8)];
  });

  // 142 poses share 120 pictures: poses that look alike name one file, and a pose that draws nothing has none.
  assert.equal(new Set(RECORDED_SPRITE_FILES.filter((file) => file !== 'blank')).size, 120);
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

  for (const file of ['src/game/actors/sheets.ts', 'src/game/entities/street-room.ts']) {
    assert.doesNotMatch(
      readFileSync(file, 'utf8'),
      /rowWidths|SpriteFrameDefinition|SPRITE_FRAMES|atlas/,
    );
  }
});

/** The eight pixels of a glyph's row as bits, the leftmost the highest. */
function glyphRow(glyphs, glyph, row) {
  let mask = 0;

  for (let x = 0; x < 8; x++) {
    mask = (mask << 1) | glyphs[glyph].pixels[row * 8 + x];
  }

  return mask;
}

test('glyph and interface artwork matches the original character rows', () => {
  const artwork = loadRuntimeArtwork();

  assert.equal(existsSync('assets/graphics/city'), false);
  assert.equal(existsSync('assets/graphics/glyphs'), false);
  assert.equal(existsSync('assets/graphics/interface'), false);
  assert.equal(artwork.glyphs.length, FONT_GLYPH_COUNT);
  const rows = Uint8Array.from({ length: FONT_GLYPH_COUNT * 8 }, (_, i) =>
    glyphRow(artwork.glyphs, Math.floor(i / 8), i % 8),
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

  assert.deepEqual([...zero.pixels.slice(0, 8)], [0, 0, 1, 1, 1, 1, 0, 0]);
});

test('a sprite bitmap is painted directly, including transparency, scaling and mirroring', () => {
  const game = new GameComponents();

  const clip = { left: 0, right: 320, top: 0, bottom: 200 };
  const image = {
    width: 2,
    height: 2,
    pixels: new Uint8Array([1, 2, 255, 3]),
    palette: [0, 1, 2, 3],
  };
  const rows = [];
  const placement = { x: 24, y: 50, mirrored: false, rowCount: 2 };

  game.spriteRenderer.paintSprite(
    image,
    placement,
    (spans, layout) => rows.push({ spans, layout }),
    clip,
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

  game.spriteRenderer.paintSprite(
    image,
    { ...placement, mirrored: true },
    (spans) => mirrored.push(spans),
    clip,
  );
  assert.deepEqual(mirrored[1], [{ leftPixel: 0, rightPixel: 2, paletteIndex: 3 }]);
});

test('animation selection updates image IDs without packed entity tile caches', () => {
  const game = new GameComponents();

  game.entities.items.forEach((actor) => {
    actor.role = undefined;
  });
  const actor = game.entities.items[0];

  const { WalkUpright: second, WalkFrontFoot: third } = actorPoses[EntityKind.Player].poses;
  const { LimbLeft: FightCloudLimbLeft } = sharedSheets.fightCloud.poses;

  Object.assign(actor, { role: EntityKind.Player, poseChanged: true, selectedPose: second });
  game.frames.showSelectedPoses();
  assert.equal(actor.shownPose, second);
  actor.poseChanged = false;
  actor.selectedPose = third;
  game.frames.showSelectedPoses();
  assert.equal(actor.shownPose, second);
  actor.poseChanged = true;
  actor.selectedPose = FightCloudLimbLeft;
  game.frames.showSelectedPoses();
  assert.equal(actor.shownPose, FightCloudLimbLeft);
  assert.equal('copyEntityFrameTilesForward' in game.frames, false);
});

test('the page and Node get the pictures the authored files hold, decoded when the game is built', () => {
  const files = readdirSync('assets/graphics', { recursive: true }).filter(
    (file) => file.endsWith('.png') && !file.startsWith('panoramas') && !file.startsWith('hud'),
  );
  const artwork = BUNDLED_ARTWORK;

  // Three pictures are not sprites; the game may have gained sprites since.
  assert.ok(['font.png', 'splash.png', 'title.png'].every((file) => files.includes(file)));

  for (const name of artwork.sprites.keys()) {
    const file = decodeIndexedPng(readFileSync(`assets/graphics/sprites/${name}.png`), name);

    assert.equal(file.transparent, 255, name);
    assert.deepEqual(
      artwork.sprites.get(name),
      { width: file.width, height: file.height, pixels: file.pixels },
      name,
    );
  }

  assert.equal(files.filter((file) => file.startsWith('sprites')).length, artwork.sprites.size);
  assert.equal(bitmapFile('splash.png').pixels.length, artwork.splash.length);
  assert.deepEqual([...artwork.splash], [...bitmapFile('splash.png').pixels]);

  const title = bitmapFile('title.png');

  assert.equal(artwork.title.width, title.width);
  assert.equal(artwork.title.height, title.height);

  // The page holds decoded pixels: no bitmap file, no decoder, no base64 text of a picture.
  const bundle = readFileSync('dist/browser-bundle.js', 'utf8');

  assert.doesNotMatch(bundle, /data:image\/bmp/);
  assert.doesNotMatch(bundle, /decodeIndexedBitmap|Unsupported or damaged indexed bitmap/);
  assert.equal(existsSync('dist/assets'), false);
  assert.doesNotMatch(readFileSync('src/game.ts', 'utf8'), /\bfetch\s*\(/);
  assert.doesNotMatch(
    readFileSync('src/resources.ts', 'utf8'),
    /spriteRows|fontTiles|SPRITE_FRAMES|rowWidths|atob|base64/,
  );
});
