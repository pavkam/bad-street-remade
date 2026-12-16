import { recordedSpawn } from './adapters/recorded/recorded-spawns.mjs';
import { recordedPoseEntries } from './adapters/recorded/pose-stand-ins.mjs';
import { RECORDED_INTERACTIONS } from './adapters/recorded/hit-numbers.mjs';
import { impactNumber } from './adapters/recorded/event-numbers.mjs';
import { recordedRoles, recordedVariantTable } from './adapters/recorded/recorded-variants.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { FAMILIES } from '../dist/game/actors/families.js';
import { rolesOf } from '../dist/game/actors/family-tables.js';
import { actorSpawns } from './adapters/shipped.mjs';
import { RECORDED_SHEETS, RECORDED_SPRITE_POSES } from './adapters/recorded/pose-numbers.mjs';
import {
  presetNumber,
  RECORDED_KINDS,
  RECORDED_PRESETS,
  recordedKindEnum,
  recordedPresetEnum,
} from './adapters/recorded/kind-numbers.mjs';
import { recordedHurt } from './adapters/recorded/recorded-hurt.mjs';
import { formerImage, recordedFileName } from './adapters/recorded/pose-pictures.mjs';
import { legacyHitIds } from './adapters/recorded/legacy-names.mjs';
import { InteractionId } from '../dist/game/actors/interactions.js';

// Everything the game is assembled from, as the engine reads it: artwork variants, spawn presets,
// roles, every pose in global image order, the interaction table, and the numbering of kinds,
// presets and hits. Pinned before the tables moved into the families; none of it may change.
const PINNED = '6fd48639d77e3219cb109400d983dfa29cfbbf96c641ce35575964a9e7b2f13d';

test('the assembled game definitions and their numbering are unchanged', () => {
  const variants = recordedVariantTable();
  const spawns = Object.fromEntries(
    RECORDED_PRESETS.map((preset) => [presetNumber(preset), recordedSpawn(actorSpawns[preset])]),
  );
  const roles = recordedRoles(RECORDED_KINDS.map((kind) => rolesOf(FAMILIES)[kind]));
  // Every pose in global order, each naming its own picture as it did before poses shared files.
  const frames = RECORDED_SHEETS.flatMap(([, kindName, sheet]) =>
    recordedPoseEntries(kindName, sheet).map(([name, pose]) =>
      recordedHurt(sheet, name, { ...pose, image: recordedFileName(formerImage(sheet, name)) }),
    ),
  );

  assert.equal(frames.length, RECORDED_SPRITE_POSES.length);
  // A hit once had one height; its bottom (equal to it for every shipped hit) was added after.
  // The game holds a reach as signed world units; the original held a byte of pixels.
  const recordedByte = (units) => (units / 2) & 255;
  const interactions = RECORDED_INTERACTIONS.map(({ height, near, far, action, damage }) => ({
    height: recordedByte(height),
    near: recordedByte(near),
    far: recordedByte(far),
    action: impactNumber(action),
    damage,
  }));
  const assembled = JSON.stringify({
    kinds: recordedKindEnum(),
    presets: recordedPresetEnum(),
    hits: legacyHitIds(InteractionId),
    variants,
    spawns,
    roles,
    frames,
    interactions,
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
