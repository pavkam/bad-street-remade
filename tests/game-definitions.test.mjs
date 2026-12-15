import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { GAME_DEFINITIONS } from '../dist/game/actors/families.js';
import { legacyHitIds } from './adapters/legacy-names.mjs';
import { InteractionId } from '../dist/game/actors/interactions.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';

// Everything the game is assembled from, as the engine reads it: artwork variants, spawn presets,
// roles, every pose in global image order, the interaction table, and the numbering of kinds,
// presets and hits. Pinned before the tables moved into the families; none of it may change.
const PINNED = '6fd48639d77e3219cb109400d983dfa29cfbbf96c641ce35575964a9e7b2f13d';

test('the assembled game definitions and their numbering are unchanged', () => {
  const { variants, spawns, roles, frames, interactions } = GAME_DEFINITIONS;
  const assembled = JSON.stringify({
    kinds: EntityKind,
    presets: SpawnPreset,
    hits: legacyHitIds(InteractionId),
    variants,
    spawns,
    roles,
    frames,
    interactions,
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
