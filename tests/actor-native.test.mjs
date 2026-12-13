import assert from 'node:assert/strict';
import test from 'node:test';
import { SpawnPreset } from '../dist/game/entities/spawn_presets.js';
import {
  COMMAND_ACTIONS,
  STAGE_ATTACK_ACTIONS,
} from '../.analysis/test-data-codecs/actors-command-actions.js';
import { readFileSync } from 'node:fs';

const { descriptors: ENTITY_DESCRIPTORS } = JSON.parse(
  readFileSync('tools/verification/actors/actor-profiles.json'),
);

import { compareActor } from './actor-native-fixture.mjs';

test('speech bubble: shared recovery is native and preserves the existing action outcome', () => {
  const after = compareActor(SpawnPreset.SpeechBubble, 3);

  assert.ok(after.game.actors.get(1));
});

// Exercise each distinct authored command choice for every stable actor identity.
// Shared command aliases are covered once per kind; player attacks use stage one's real choices.
for (const [preset, descriptor] of ENTITY_DESCRIPTORS.entries()) {
  if (ENTITY_DESCRIPTORS.findIndex((entry) => entry.role === descriptor.role) !== preset) {
    continue;
  }

  const lengths = [32, 28, 28, 4, 2, 28, 28, 28, 28, 32, 2, 1, 28, 4, 28, 2, 2];
  const choices = COMMAND_ACTIONS[descriptor.actionSet].commands.slice(
    0,
    lengths[descriptor.actionSet],
  );

  if (descriptor.role === 0) {
    choices.splice(16, 16, ...STAGE_ATTACK_ACTIONS[1]);
  }

  const tested = new Set();

  for (const [command, action] of choices.entries()) {
    if (action === 0 || tested.has(action) || (descriptor.role === 1 && command === 10)) {
      continue;
    }

    tested.add(action);
    test(`native actor ${descriptor.role}, command ${command}: state, motion and randomness`, () => {
      compareActor(preset, command, 48);
    });
  }
}
