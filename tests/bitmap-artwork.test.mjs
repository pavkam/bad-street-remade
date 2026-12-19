import { UnitKind } from './adapters/recorded/kinds.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { game as createGame } from '../dist/game/game.js';
import artwork from '../dist/compiled-artwork.js';
import { decodeIndexedPng } from '../tools/build/indexed-png.mjs';

import { bitmapFile, fileBitmap, loadRuntimeArtwork } from './adapters/artwork.mjs';
import { posePictures } from '../dist/units/shared/pose-sheet.js';
import { sharedSheets, unitPoses } from '../dist/units/families.js';
import { SHIPPED_STREETS } from '../dist/streets/shipped-streets.js';
import { bringIn } from './adapters/street-units.mjs';

test('sprite folders belong to a street actor, the player or a shared animation', () => {
  const owners = new Set([
    UnitKind.Player,
    ...SHIPPED_STREETS.flatMap((street) => street.units.map((unit) => unit.name)),
    ...Object.values(sharedSheets).map((sheet) => sheet.folder),
  ]);

  for (const path of artwork.sprites.keys()) {
    const [folder] = path.split('/');

    assert.ok(owners.has(folder), path);
  }
});

test('every visible pose and animation frame has a nonempty picture', () => {
  const { sprites } = loadRuntimeArtwork();
  const sheets = [...Object.values(unitPoses), ...Object.values(sharedSheets)];
  // A pose that draws nothing names no picture.
  const files = new Set(sheets.flatMap(({ poses }) => Object.values(poses).flatMap(posePictures)));

  for (const file of files) {
    const { width, height, pixels } = sprites.get(file);

    assert.equal(pixels.length, width * height, file);
    assert.ok(
      pixels.some((color) => color !== 255),
      `${file} shows something`,
    );
  }
});

test('animation selection updates image IDs without packed entity tile caches', () => {
  const game = createGame();

  const actor = bringIn(game, 'player').state;

  const { WalkRearFootRaised: second, WalkHeelFirst: third } = unitPoses[UnitKind.Player].poses;
  const { LimbOutLeft: FightCloudLimbLeft } = sharedSheets.fightCloud.poses;

  Object.assign(actor, { poseChanged: true, selectedPose: second });
  game.playfield.units.showSelectedPoses();
  assert.equal(actor.shownPose, second);
  actor.poseChanged = false;
  actor.selectedPose = third;
  game.playfield.units.showSelectedPoses();
  assert.equal(actor.shownPose, second);
  actor.poseChanged = true;
  actor.selectedPose = FightCloudLimbLeft;
  game.playfield.units.showSelectedPoses();
  assert.equal(actor.shownPose, FightCloudLimbLeft);
});

test('the page and Node get the pictures the authored files hold, decoded when the game is built', () => {
  const files = readdirSync('assets/graphics', { recursive: true }).filter(
    (file) => file.endsWith('.png') && !file.startsWith('panoramas') && !file.startsWith('hud'),
  );

  assert.equal(existsSync('assets/graphics/city'), false);
  assert.equal(existsSync('assets/graphics/glyphs'), false);
  assert.equal(existsSync('assets/graphics/interface'), false);
  assert.ok(
    ['menu.png', 'pause.png', 'scores.png', 'splash.png', 'title.png'].every((file) =>
      files.includes(file),
    ),
  );

  for (const name of artwork.sprites.keys()) {
    const path = `assets/graphics/sprites/${name}.png`;

    assert.equal(decodeIndexedPng(readFileSync(path), name).transparent, 255, name);
    assert.deepEqual(artwork.sprites.get(name), fileBitmap(path), name);
  }

  assert.equal(files.filter((file) => file.startsWith('sprites')).length, artwork.sprites.size);
  assert.deepEqual(artwork.menu, fileBitmap('assets/graphics/menu.png'));
  assert.deepEqual(artwork.pause, fileBitmap('assets/graphics/pause.png'));
  assert.deepEqual(artwork.scores, fileBitmap('assets/graphics/scores.png'));
  assert.deepEqual(artwork.splash, fileBitmap('assets/graphics/splash.png'));

  const title = bitmapFile('title.png');

  assert.equal(artwork.title.width, title.width);
  assert.equal(artwork.title.height, title.height);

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
