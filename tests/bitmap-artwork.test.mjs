import { UnitKind } from '../dist/units/kinds.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { Game } from '../dist/game/game.js';
import { BUNDLED_ARTWORK } from '../dist/artwork/bundled-artwork.js';
import { decodeIndexedPng } from '../tools/build/indexed-png.mjs';

import { createHash } from 'node:crypto';

import { FONT_GLYPH_COUNT, GlyphTile } from '../dist/artwork/font-tiles.js';
import { bitmapFile, fileBitmap, loadRuntimeArtwork } from './adapters/artwork.mjs';
import { sharedSheets, unitPoses } from '../dist/units/families.js';
import { RECORDED_SPRITE_FILES } from './adapters/recorded/pose-numbers.mjs';

test('every pose that draws something has a picture of its own file', () => {
  const { sprites } = loadRuntimeArtwork();
  const files = new Set(RECORDED_SPRITE_FILES.filter((file) => file !== 'blank'));

  // 142 poses share 120 pictures: poses that look alike name one file, and a pose that draws nothing has none.
  assert.equal(RECORDED_SPRITE_FILES.length, 142);
  assert.equal(files.size, 120);

  for (const file of files) {
    const { width, height, pixels } = sprites.get(file);

    assert.equal(pixels.length, width * height, file);
    assert.ok(
      pixels.some((colour) => colour !== 255),
      `${file} shows something`,
    );
  }
});

/** The eight pixels of a glyph's row as bits, the leftmost the highest. */
function glyphRow(glyphs, glyph, row) {
  let mask = 0;

  for (let x = 0; x < 8; x++) {
    // A glyph's pixel is set where it is not a hole.
    mask = (mask << 1) | Number(glyphs[glyph].pixels[row * 8 + x] !== 0);
  }

  return mask;
}

test('glyph and interface artwork matches the original character rows', () => {
  const artwork = loadRuntimeArtwork();

  assert.equal(existsSync('assets/graphics/city'), false);
  assert.equal(existsSync('assets/graphics/glyphs'), false);
  assert.equal(existsSync('assets/graphics/interface'), false);
  assert.equal(artwork.glyphs.length, FONT_GLYPH_COUNT);
  // Tiles 11 to 14 were the original's stamina and lives bar pieces, drawn into the font by rule. The
  // font has no glyph there any more (the panel draws its bars from its own pictures), so their
  // original rows stand in for them here and the hash still covers the original's whole set.
  const DOTTED = 0b10101010;
  const FILLED = 0b10111111;
  const EDGE = 0b10000000;
  const originalBarRows = {
    11: [DOTTED, FILLED, FILLED, FILLED, FILLED, FILLED, DOTTED, 0],
    12: [EDGE, EDGE, EDGE, EDGE, EDGE, EDGE, EDGE, 0],
    13: [0, 0, DOTTED, FILLED, FILLED, FILLED, DOTTED, 0],
    14: [0, 0, EDGE, EDGE, EDGE, EDGE, EDGE, 0],
  };
  const rows = Uint8Array.from({ length: FONT_GLYPH_COUNT * 8 }, (_, i) => {
    const tile = Math.floor(i / 8);

    return originalBarRows[tile]?.[i % 8] ?? glyphRow(artwork.glyphs, tile, i % 8);
  });

  // The sheet holds the first 47 of the 76 individual glyph bitmaps this font replaced. This is
  // the hash of exactly those rows, computed from the old files at commit 4f4d045. The other 29
  // were fragments of a large title logo (tile codes 47 to 73) and two blanks that no text,
  // HUD, score, high-score name or stage digit can select.
  assert.equal(
    createHash('sha256').update(rows).digest('hex'),
    '248d7ce6b66315fbb94d072673c4c9bdaa786e480f35a1b5d9a409d6c14e5889',
  );

  const zero = artwork.glyphs[GlyphTile.digitZero];

  assert.deepEqual(
    [...zero.pixels.slice(0, 8)].map((pixel) => Number(pixel !== 0)),
    [0, 0, 1, 1, 1, 1, 0, 0],
  );
});

test('animation selection updates image IDs without packed entity tile caches', () => {
  const game = new Game();

  game.slots.items.forEach((actor) => {
    actor.role = undefined;
  });
  const actor = game.slots.items[0];

  const { WalkUpright: second, WalkFrontFoot: third } = unitPoses[UnitKind.Player].poses;
  const { LimbLeft: FightCloudLimbLeft } = sharedSheets.fightCloud.poses;

  Object.assign(actor, { role: UnitKind.Player, poseChanged: true, selectedPose: second });
  game.slots.showSelectedPoses();
  assert.equal(actor.shownPose, second);
  actor.poseChanged = false;
  actor.selectedPose = third;
  game.slots.showSelectedPoses();
  assert.equal(actor.shownPose, second);
  actor.poseChanged = true;
  actor.selectedPose = FightCloudLimbLeft;
  game.slots.showSelectedPoses();
  assert.equal(actor.shownPose, FightCloudLimbLeft);
});

test('the page and Node get the pictures the authored files hold, decoded when the game is built', () => {
  const files = readdirSync('assets/graphics', { recursive: true }).filter(
    (file) => file.endsWith('.png') && !file.startsWith('panoramas') && !file.startsWith('hud'),
  );
  const artwork = BUNDLED_ARTWORK;

  // Three pictures are not sprites; the game may have gained sprites since.
  assert.ok(['font.png', 'splash.png', 'title.png'].every((file) => files.includes(file)));

  for (const name of artwork.sprites.keys()) {
    const path = `assets/graphics/sprites/${name}.png`;

    assert.equal(decodeIndexedPng(readFileSync(path), name).transparent, 255, name);
    assert.deepEqual(artwork.sprites.get(name), fileBitmap(path), name);
  }

  assert.equal(files.filter((file) => file.startsWith('sprites')).length, artwork.sprites.size);
  assert.deepEqual(artwork.splash, fileBitmap('assets/graphics/splash.png'));

  const title = bitmapFile('title.png');

  assert.equal(artwork.title.width, title.width);
  assert.equal(artwork.title.height, title.height);

  // The page holds decoded pixels: no bitmap file, no decoder, no base64 text of a picture.
  const bundle = readFileSync('dist/browser-bundle.js', 'utf8');

  assert.doesNotMatch(bundle, /data:image\/bmp/);
  assert.doesNotMatch(bundle, /decodeIndexedBitmap|Unsupported or damaged indexed bitmap/);
  assert.equal(existsSync('dist/assets'), false);
  assert.doesNotMatch(readFileSync('src/game/game.ts', 'utf8'), /\bfetch\s*\(/);
  assert.doesNotMatch(
    readFileSync('src/game/game.ts', 'utf8'),
    /spriteRows|fontTiles|SPRITE_FRAMES|rowWidths|atob|base64/,
  );
});
