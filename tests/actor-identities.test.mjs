import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { SpawnPreset } from '../dist/game/entities/spawn_presets.js';
import { ENTITY_DESCRIPTORS } from '../dist/data/entities.js';
import { ANIMATION_CONTENT as basketBaller } from '../dist/data/actor-animations/basket-baller.js';
import { ANIMATION_CONTENT as granny } from '../dist/data/actor-animations/granny.js';
import { ANIMATION_CONTENT as gorilla } from '../dist/data/actor-animations/gorilla.js';
import { ANIMATION_CONTENT as karateGuy } from '../dist/data/actor-animations/karate-guy.js';
import { ANIMATION_CONTENT as mafioso } from '../dist/data/actor-animations/mafioso.js';
import { ANIMATION_CONTENT as scalper } from '../dist/data/actor-animations/scalper.js';
import { ANIMATION_CONTENT as bubbles } from '../dist/data/actor-animations/speech-bubble.js';
import {
  BombImage,
  GorillaAttackImage,
  MafiosoBladeImage,
  SpeechBubbleImage,
} from '../dist/data/sprite-frames.js';
import { BUNDLED_ARTWORK } from '../dist/resources.js';
import { embeddedBitmapFile, loadRuntimeArtwork } from './artwork.mjs';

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
    ENTITY_DESCRIPTORS.map(({ role }) => role),
    [0, 1, 2, 3, 8, 4, 5, 6, 7, 9, 10, 11, 1, 4, 12, 13, 14, 15, 16, 17, 18, 19],
  );
  assert.equal(SpawnPreset.MafiosoA, 1);
  assert.equal(SpawnPreset.MafiosoB, 12);
  assert.equal(SpawnPreset.GrannyA, 5);
  assert.equal(SpawnPreset.GrannyB, 13);
});

test('linked attack and drop names agree with their spawning characters', () => {
  assert.equal(basketBaller.basketBallerPatrol.spawns[0].preset, SpawnPreset.Basketball);
  assert.equal(granny.grannyProjectileAttack.spawns[0].preset, SpawnPreset.GrannyPurse);
  assert.equal(gorilla.gorillaProjectileAttack.spawns[0].preset, SpawnPreset.GorillaAttack);
  assert.equal(gorilla.gorillaJumpAttack.spawns[0].preset, SpawnPreset.GorillaAttack);
  assert.equal(karateGuy.karateGuyFirstProjectile.spawns[0].preset, SpawnPreset.KarateHands);
  assert.equal(mafioso.mafiosoFirstStrike.spawns[0].preset, SpawnPreset.MafiosoBlade);
  assert.deepEqual(
    scalper.scalperPlayerEncounter.spawns.map(({ preset }) => preset),
    [SpawnPreset.Bomb, SpawnPreset.FlyingHeart],
  );
});

test('speech and attack image labels retain their original frame correspondence', () => {
  assert.equal(bubbles.showExclamationBubble.frames[0].image, SpeechBubbleImage.Exclamation);
  assert.equal(bubbles.showNiceDogBubble.frames[0].image, SpeechBubbleImage.NiceDog);
  assert.equal(bubbles.showBruteBubble.frames[0].image, SpeechBubbleImage.Brute);
  assert.deepEqual(
    BUNDLED_ARTWORK.sprites.slice(115, 118),
    [
      'sprites/speech-bubble/exclamation.bmp',
      'sprites/speech-bubble/nice-dog.bmp',
      'sprites/speech-bubble/brute.bmp',
    ].map(embeddedBitmapFile),
  );
  assert.deepEqual(
    BUNDLED_ARTWORK.sprites.slice(101, 104),
    [
      'sprites/gorilla-attack/arm-00.bmp',
      'sprites/gorilla-attack/arm-01.bmp',
      'sprites/gorilla-attack/banana.bmp',
    ].map(embeddedBitmapFile),
  );
  assert.equal(GorillaAttackImage.Banana, 2);
  assert.equal(MafiosoBladeImage.Diagonal, 1);
  assert.equal(BombImage.Explosion, 2);
  assert.equal(
    BUNDLED_ARTWORK.sprites[107],
    embeddedBitmapFile('sprites/basketball/basketball-00.bmp'),
  );
  assert.equal(BUNDLED_ARTWORK.sprites[141], embeddedBitmapFile('sprites/bomb/explosion.bmp'));
});

test('player filenames are local and all blank lifecycle images remain present', () => {
  assert.deepEqual(
    BUNDLED_ARTWORK.sprites.slice(0, 33),
    Array.from({ length: 33 }, (_, i) =>
      embeddedBitmapFile(`sprites/player/player-${String(i).padStart(2, '0')}.bmp`),
    ),
  );
  assert.ok(readdirSync('assets/graphics/sprites').every((name) => !name.startsWith('role-')));
  const artwork = loadRuntimeArtwork();

  for (const frame of [122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 134]) {
    const image = artwork.sprites[frame];

    assert.equal(image.width, 1, `frame ${frame} width`);
    assert.equal(image.height, 1, `frame ${frame} height`);
    assert.deepEqual([...image.pixels], [0], `frame ${frame} blank`);
  }

  assert.equal(BUNDLED_ARTWORK.sprites[122], embeddedBitmapFile('sprites/motorcyclist/hidden.bmp'));
  assert.equal(
    BUNDLED_ARTWORK.sprites[134],
    embeddedBitmapFile('sprites/invisible-projectile/invisible-projectile-00.bmp'),
  );
});
