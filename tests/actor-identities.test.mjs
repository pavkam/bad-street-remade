import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { actorSpawns } from '../dist/data/spawns.js';
import { actorPoses, firstSpriteImage, spriteFiles } from '../dist/data/actor-poses.js';
import { actorArtwork } from '../tools/actor-artwork.mjs';
import { BASKET_BALLER_MOVES as basketBaller } from '../dist/data/actor-animations/basket-baller.js';
import { GRANNY_MOVES as granny } from '../dist/data/actor-animations/granny.js';
import { GORILLA_MOVES as gorilla } from '../dist/data/actor-animations/gorilla.js';
import { KARATE_GUY_MOVES as karateGuy } from '../dist/data/actor-animations/karate-guy.js';
import { MAFIOSO_MOVES as mafioso } from '../dist/data/actor-animations/mafioso.js';
import { SCALPER_MOVES as scalper } from '../dist/data/actor-animations/scalper.js';
import { SPEECH_BUBBLE_MOVES as bubbles } from '../dist/data/actor-animations/speech-bubble.js';
import { BUNDLED_ARTWORK } from '../dist/resources.js';
import { embeddedBitmapFile, inPoseOrder, loadRuntimeArtwork } from './adapters/artwork.mjs';
import { recordedEntity } from './adapters/recorded-entity.mjs';

const SpeechBubbleImage = actorPoses[EntityKind.SpeechBubble].frames;
const GorillaAttackImage = actorPoses[EntityKind.GorillaAttack].frames;
const MafiosoBladeImage = actorPoses[EntityKind.MafiosoBlade].frames;
const BombImage = actorPoses[EntityKind.Bomb].frames;

// These IDs are original content contracts; renaming must not shift an actor or preset.
const identities = [
  'Player',
  'Mafioso',
  'BasketBaller',
  'MafiosoBlade',
  'Granny',
  'Gorilla',
  'Bulldog',
  'KarateGuy',
  'GorillaAttack',
  'GrannyPurse',
  'KarateHands',
  'Basketball',
  'Fatty',
  'SpeechBubble',
  'Motorcyclist',
  'InvisibleScalper',
  'FlyingHeart',
  'InvisibleProjectile',
  'Scalper',
  'Bomb',
];

test('named actor classes retain every original content ID and spawn identity', () => {
  const game = new GameComponents();

  assert.deepEqual(Object.keys(EntityKind), identities);

  for (const [id, name] of identities.entries()) {
    assert.equal(EntityKind[name], id);
    game.actors.release(1);
    game.entities.items[1].role = id;
    assert.equal(game.actors.create(1).constructor.name, `${name}Actor`);
  }

  assert.deepEqual(
    Object.values(actorSpawns).map(({ role }) => role),
    [0, 1, 2, 3, 8, 4, 5, 6, 7, 9, 10, 11, 1, 4, 12, 13, 14, 15, 16, 17, 18, 19],
  );
  assert.equal(SpawnPreset.MafiosoFromRight, 1);
  assert.equal(SpawnPreset.MafiosoFromLeft, 12);
  assert.equal(SpawnPreset.GrannyFromRight, 5);
  assert.equal(SpawnPreset.GrannyFromLeft, 13);
});

test('all spawn presets enter with their original position, facing, health and expiry', () => {
  // Original 27D0 resets the pool before 2819 initializes each preset.
  // Each row is role, stamina, timeout steps, scene X/Y, facing, geometry facing and direction.
  const entries = [
    [0, 10, 255, 460, 236, 0, 0, 0],
    [1, 3, 40, 380, 227, 1, 1, 255],
    [2, 6, 255, 380, 227, 1, 1, 255],
    [3, 3, 255, 0, 236, 0, 0, 0],
    [8, 3, 255, 0, 236, 0, 0, 0],
    [4, 4, 15, 380, 227, 1, 1, 255],
    [5, 5, 90, 360, 227, 1, 1, 255],
    [6, 5, 30, 400, 227, 0, 0, 0],
    [7, 4, 80, 380, 227, 1, 1, 255],
    [9, 3, 255, 0, 236, 0, 0, 0],
    [10, 3, 255, 0, 236, 0, 0, 0],
    [11, 3, 255, 0, 236, 0, 0, 0],
    [1, 4, 30, 400, 227, 0, 0, 0],
    [4, 3, 20, 400, 227, 0, 0, 0],
    [12, 5, 255, 380, 227, 1, 1, 255],
    [13, 3, 3, 0, 143, 0, 0, 0],
    [14, 10, 255, 400, 227, 0, 0, 0],
    [15, 3, 255, 400, 227, 0, 0, 0],
    [16, 3, 255, 0, 236, 0, 0, 0],
    [17, 3, 255, 0, 236, 0, 0, 0],
    [18, 10, 8, 340, 227, 1, 1, 255],
    [19, 3, 255, 0, 236, 0, 0, 0],
  ];

  assert.equal(Object.keys(actorSpawns).length, entries.length);

  for (const [preset, expected] of entries.entries()) {
    const game = new GameComponents();

    game.entityAssets.resetEntityPool();
    game.session.initializeEntityHeightLanes();
    assert.ok(game.entityAssets.initializeEntityFromDescriptor(0, preset).initialized);
    const { role, health, timeout, x, y, facing, geometryFacing, direction } = recordedEntity(
      game.entities.items[0],
    );

    assert.deepEqual(
      [role, health, timeout, x, y, facing, geometryFacing, direction],
      expected,
      SpawnPreset[preset],
    );
  }
});

test('linked attack and drop names agree with their spawning characters', () => {
  assert.equal(basketBaller.basketBallerPatrol.ball.preset, SpawnPreset.Basketball);
  assert.equal(granny.grannyProjectileAttack.purse.preset, SpawnPreset.GrannyPurse);
  assert.equal(gorilla.gorillaProjectileAttack.attack.preset, SpawnPreset.GorillaAttack);
  assert.equal(gorilla.gorillaJumpAttack.shockwave.preset, SpawnPreset.GorillaAttack);
  assert.equal(karateGuy.karateGuyFirstProjectile.blast.preset, SpawnPreset.KarateHands);
  assert.equal(mafioso.mafiosoFirstStrike.blade.preset, SpawnPreset.MafiosoBlade);
  assert.deepEqual(
    [scalper.scalperPlayerEncounter.bomb, scalper.scalperPlayerEncounter.heart].map(
      ({ preset }) => preset,
    ),
    [SpawnPreset.Bomb, SpawnPreset.FlyingHeart],
  );
});

test('speech and attack image labels retain their original frame correspondence', () => {
  assert.equal(bubbles.showExclamationBubble.pop.image, SpeechBubbleImage.Exclamation);
  assert.equal(bubbles.showNiceDogBubble.drift.image, SpeechBubbleImage.NiceDog);
  assert.equal(bubbles.showBruteBubble.drift.image, SpeechBubbleImage.Brute);
  assert.deepEqual(
    inPoseOrder(BUNDLED_ARTWORK.sprites).slice(115, 118),
    [
      'sprites/speech-bubble/exclamation.bmp',
      'sprites/speech-bubble/nice-dog.bmp',
      'sprites/speech-bubble/brute.bmp',
    ].map(embeddedBitmapFile),
  );
  assert.deepEqual(
    inPoseOrder(BUNDLED_ARTWORK.sprites).slice(101, 104),
    [
      'sprites/gorilla-attack/arm-first.bmp',
      'sprites/gorilla-attack/arm-second.bmp',
      'sprites/gorilla-attack/banana.bmp',
    ].map(embeddedBitmapFile),
  );
  assert.equal(GorillaAttackImage.Banana, 2);
  assert.equal(MafiosoBladeImage.Diagonal, 1);
  assert.equal(BombImage.Explosion, 2);
  assert.equal(
    inPoseOrder(BUNDLED_ARTWORK.sprites)[107],
    embeddedBitmapFile('sprites/basketball/ball.bmp'),
  );
  assert.equal(
    inPoseOrder(BUNDLED_ARTWORK.sprites)[141],
    embeddedBitmapFile('sprites/bomb/explosion.bmp'),
  );
});

test('player filenames are local and all blank lifecycle images remain present', () => {
  assert.deepEqual(
    inPoseOrder(BUNDLED_ARTWORK.sprites).slice(0, 33),
    Object.values(actorPoses[EntityKind.Player].poses).map(({ image }) =>
      embeddedBitmapFile(`sprites/${image}`),
    ),
  );
  assert.ok(readdirSync('assets/graphics/sprites').every((name) => !name.startsWith('role-')));
  const artwork = loadRuntimeArtwork();

  for (const frame of [122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 134]) {
    const image = inPoseOrder(artwork.sprites)[frame];

    assert.equal(image.width, 1, `frame ${frame} width`);
    assert.equal(image.height, 1, `frame ${frame} height`);
    assert.deepEqual([...image.pixels], [0], `frame ${frame} blank`);
  }

  assert.equal(
    inPoseOrder(BUNDLED_ARTWORK.sprites)[122],
    embeddedBitmapFile('sprites/motorcyclist/hidden.bmp'),
  );
  assert.equal(
    inPoseOrder(BUNDLED_ARTWORK.sprites)[134],
    embeddedBitmapFile('sprites/invisible-projectile/blank.bmp'),
  );
});

test('all 142 named poses select their individual source image on the rendered frame', () => {
  const game = new GameComponents();
  const actor = game.entities.items[0];
  const images = inPoseOrder(loadRuntimeArtwork().sprites);
  const blanks = [];
  let frame = 0;

  for (const [kind, name] of identities.entries()) {
    const sheet = actorPoses[kind];

    assert.equal(firstSpriteImage(kind), frame, name);

    for (const [pose, index] of Object.entries(sheet.frames)) {
      Object.assign(actor, { role: kind, frameSelector: index, framePhase: 0 });
      game.frames.updateEntitySpriteFrames();
      const where = `${name}.${pose}`;

      assert.equal(actor.renderedFrame, frame, where);
      assert.equal(
        inPoseOrder(BUNDLED_ARTWORK.sprites)[frame],
        embeddedBitmapFile(`sprites/${sheet.poses[pose].image}`),
        where,
      );
      const { width, height, pixels } = images[frame];

      if (width === 1 && height === 1 && pixels[0] === 0) {
        blanks.push(frame);
      }

      frame++;
    }
  }

  assert.equal(frame, 142);
  assert.deepEqual(blanks, [72, 91, 95, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 134]);
});

test('the artwork build rejects duplicate, missing and dangling pose images', async () => {
  const duplicate = [...spriteFiles];

  duplicate[1] = duplicate[0];
  await assert.rejects(actorArtwork('.', duplicate), /Two poses/);
  await assert.rejects(actorArtwork('.', spriteFiles.slice(1)), /Every sprite/);
  const unknown = [...spriteFiles];

  unknown[0] = 'player/missing-pose.bmp';
  await assert.rejects(actorArtwork('.', unknown), /Every sprite/);
});
