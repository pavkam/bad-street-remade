import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { actorSpawns } from './adapters/shipped.mjs';
import { actorPoses, sharedPoses, spriteFiles } from '../dist/game/actors/sheets.js';
import { shippedArtwork } from '../tools/build/shipped-artwork.mjs';
import { moves as basketBaller } from '../dist/game/actors/basket-baller/moves.js';
import { moves as granny } from '../dist/game/actors/granny/moves.js';
import { moves as gorilla } from '../dist/game/actors/gorilla/moves.js';
import { moves as karateGuy } from '../dist/game/actors/karate/moves.js';
import { moves as mafioso } from '../dist/game/actors/mafioso/moves.js';
import { moves as scalper } from '../dist/game/actors/scalper/moves.js';
import { moves as bubbles } from '../dist/game/actors/props/speech-bubble-moves.js';
import { BUNDLED_ARTWORK } from '../dist/resources.js';
import { bitmapFile, inPoseOrder, loadRuntimeArtwork } from './adapters/artwork.mjs';
import { recordedEntity } from './adapters/recorded/recorded-entity.mjs';
import {
  kindNumber,
  presetNumber,
  presetOfNumber,
  RECORDED_PRESETS,
} from './adapters/recorded/kind-numbers.mjs';
import { recordedFrame } from './adapters/recorded/recorded-poses.mjs';
import { recordedPose, recordedPoseEntries } from './adapters/recorded/pose-stand-ins.mjs';
import { firstPoseName, localNumber, numberOfPose } from './adapters/recorded/pose-numbers.mjs';

const SpeechBubblePoses = actorPoses[EntityKind.SpeechBubble].poses;
const localOf = (kind, name) => localNumber(kind, name);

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

  // The original's kinds keep their names and their order; a kind added since follows them.
  assert.deepEqual(Object.keys(EntityKind).slice(0, identities.length), identities);

  for (const [id, name] of identities.entries()) {
    assert.equal(kindNumber(EntityKind[name]), id);
    game.actors.release(1);
    game.entities.items[1].role = EntityKind[name];
    assert.equal(game.actors.create(1).constructor.name, `${name}Actor`);
  }

  assert.deepEqual(
    RECORDED_PRESETS.map((preset) => kindNumber(actorSpawns[preset].role)),
    [0, 1, 2, 3, 8, 4, 5, 6, 7, 9, 10, 11, 1, 4, 12, 13, 14, 15, 16, 17, 18, 19],
  );
  assert.equal(presetNumber(SpawnPreset.MafiosoFromRight), 1);
  assert.equal(presetNumber(SpawnPreset.MafiosoFromLeft), 12);
  assert.equal(presetNumber(SpawnPreset.GrannyFromRight), 5);
  assert.equal(presetNumber(SpawnPreset.GrannyFromLeft), 13);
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

  assert.equal(RECORDED_PRESETS.length, entries.length);

  for (const [number, expected] of entries.entries()) {
    const preset = presetOfNumber(number);
    const game = new GameComponents();

    game.entityAssets.resetEntityPool();
    assert.ok(
      game.entityAssets.initializeEntityFromDescriptor(game.entities.slot(0), preset) === 'spawned',
    );
    const { role, health, timeout, x, y, facing, geometryFacing, direction } = recordedEntity(
      game.entities.items[0],
    );

    assert.deepEqual(
      [role, health, timeout, x, y, facing, geometryFacing, direction],
      expected,
      preset,
    );
  }
});

test('linked attack and drop names agree with their spawning characters', () => {
  assert.equal(basketBaller.patrol.ball.preset, SpawnPreset.Basketball);
  assert.equal(granny.projectileAttack.purse.preset, SpawnPreset.GrannyPurse);
  assert.equal(gorilla.projectileAttack.attack.preset, SpawnPreset.GorillaAttack);
  assert.equal(gorilla.jumpAttack.shockwave.preset, SpawnPreset.GorillaAttack);
  assert.equal(karateGuy.firstProjectile.blast.preset, SpawnPreset.KarateHands);
  assert.equal(mafioso.firstStrike.blade.preset, SpawnPreset.MafiosoBlade);
  assert.deepEqual(
    [scalper.playerEncounter.bomb, scalper.playerEncounter.heart].map(({ preset }) => preset),
    [SpawnPreset.Bomb, SpawnPreset.FlyingHeart],
  );
});

test('speech and attack image labels retain their original frame correspondence', () => {
  assert.equal(bubbles.showExclamationBubble.pop.pose, SpeechBubblePoses.Exclamation);
  assert.equal(bubbles.showNiceDogBubble.drift.pose, SpeechBubblePoses.NiceDog);
  assert.equal(bubbles.showBruteBubble.drift.pose, SpeechBubblePoses.Brute);
  assert.deepEqual(
    inPoseOrder(BUNDLED_ARTWORK.sprites).slice(115, 118),
    [
      'sprites/speech-bubble/exclamation',
      'sprites/speech-bubble/nice-dog',
      'sprites/speech-bubble/brute',
    ].map(bitmapFile),
  );
  assert.deepEqual(
    inPoseOrder(BUNDLED_ARTWORK.sprites).slice(101, 104),
    [
      'sprites/gorilla-attack/arm-level',
      'sprites/gorilla-attack/arm-raised',
      'sprites/gorilla-attack/banana',
    ].map(bitmapFile),
  );
  assert.equal(localOf(EntityKind.GorillaAttack, 'Banana'), 2);
  assert.equal(localOf(EntityKind.MafiosoBlade, 'Diagonal'), 1);
  assert.equal(localOf(EntityKind.Bomb, 'Explosion'), 2);
  assert.deepEqual(
    inPoseOrder(BUNDLED_ARTWORK.sprites)[107],
    bitmapFile('sprites/basketball/ball'),
  );
  assert.deepEqual(inPoseOrder(BUNDLED_ARTWORK.sprites)[141], bitmapFile('sprites/bomb/explosion'));
});

test('player filenames are local and all blank lifecycle images remain present', () => {
  assert.deepEqual(
    inPoseOrder(BUNDLED_ARTWORK.sprites).slice(0, 33),
    Object.values(actorPoses[EntityKind.Player].poses).map(({ image }) =>
      bitmapFile(`sprites/${image}`),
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

  assert.deepEqual(inPoseOrder(BUNDLED_ARTWORK.sprites)[122], bitmapFile('sprites/blank'));
  assert.deepEqual(inPoseOrder(BUNDLED_ARTWORK.sprites)[134], bitmapFile('sprites/blank'));
});

test('all 142 named poses select their individual source image on the rendered frame', () => {
  const game = new GameComponents();
  const actor = game.entities.items[0];
  const images = inPoseOrder(loadRuntimeArtwork().sprites);
  const blanks = [];
  let frame = 0;

  for (const name of identities) {
    const kind = EntityKind[name];
    const sheet = actorPoses[kind];

    assert.equal(numberOfPose({ kind, name: firstPoseName(kind) }), frame, name);

    for (const [pose] of recordedPoseEntries(kind, sheet)) {
      const shown = recordedPose({ kind, name: pose });

      // A pose the game no longer has holds its place in the recorded order and draws nothing.
      if (!Object.values(sheet.poses).includes(shown) && !sharedPoses.has(shown)) {
        assert.equal(numberOfPose({ kind, name: pose }), frame, `${name}.${pose}`);
        blanks.push(frame++);

        continue;
      }

      Object.assign(actor, { role: kind, selectedPose: shown, poseChanged: true });
      game.frames.showSelectedPoses();
      const where = `${name}.${pose}`;

      assert.equal(actor.shownPose, shown, where);
      assert.equal(recordedFrame(actor.shownPose), frame, where);
      assert.deepEqual(
        inPoseOrder(BUNDLED_ARTWORK.sprites)[frame],
        bitmapFile(`sprites/${shown.image ?? 'blank'}`),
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

test('the artwork build accepts a shared picture and rejects missing and dangling pose images', async () => {
  await shippedArtwork('.', spriteFiles);
  await assert.rejects(shippedArtwork('.', spriteFiles.slice(1)), /No pose names this picture/);
  const unknown = [...spriteFiles];

  unknown[0] = 'player/missing-pose';
  await assert.rejects(shippedArtwork('.', unknown), /No pose names this picture/);
});
