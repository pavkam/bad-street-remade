import { UnitKind } from '../dist/units/kinds.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { Game } from '../dist/game/game.js';
import { BUNDLED_ARTWORK } from '../dist/artwork/index.js';
import { decodeIndexedPng } from '../tools/build/indexed-png.mjs';

import { bitmapFile, fileBitmap, loadRuntimeArtwork } from './adapters/artwork.mjs';
import { sharedSheets, unitPoses } from '../dist/units/families.js';

test('every pose that draws something has a picture of its own file', () => {
  const { sprites } = loadRuntimeArtwork();
  const sheets = [...Object.values(unitPoses), ...Object.values(sharedSheets)];
  // A pose that draws nothing names no picture.
  const files = new Set(
    sheets.flatMap(({ poses }) =>
      Object.values(poses).flatMap(({ image }) => (image === undefined ? [] : [image])),
    ),
  );

  for (const file of files) {
    const { width, height, pixels } = sprites.get(file);

    assert.equal(pixels.length, width * height, file);
    assert.ok(
      pixels.some((colour) => colour !== 255),
      `${file} shows something`,
    );
  }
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

  assert.equal(existsSync('assets/graphics/city'), false);
  assert.equal(existsSync('assets/graphics/glyphs'), false);
  assert.equal(existsSync('assets/graphics/interface'), false);
  assert.ok(['splash.png', 'title.png'].every((file) => files.includes(file)));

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

  for (const [name, picture] of artwork.hud) {
    assert.deepEqual(picture, fileBitmap(`assets/graphics/hud/${name}.png`), name);
  }

  assert.deepEqual(artwork.title, fileBitmap('assets/graphics/title.png'));

  // The page receives RGBA pixels. The PNG decoder stays in the build.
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
