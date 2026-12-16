import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import * as combat from '../dist/game/actors/shared/combat-moves.js';
import * as movement from '../dist/game/actors/shared/movement-moves.js';
import * as effects from '../dist/game/actors/shared/effect-moves.js';
import * as recovery from '../dist/game/actors/shared/recovery-moves.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { recordedCombatMoves } from './adapters/recorded/legacy-names.mjs';
import { recordedAuthoring } from './adapters/recorded/recorded-authoring.mjs';
import { recordedSelectors } from './adapters/recorded/recorded-selectors.mjs';

// The moves every combatant shares (reactions, walking, removal, the motorcyclist's recovery), as
// consumers saw them before they moved out of src/data/actor-animations/ and onto step().
const PINNED = '944907b6195547e365af80e4c651849667468dd7f787a944d9fc3c0605f4cf51';

test('the shared reactions assemble to exactly the values they had as separate tables', () => {
  // The reactions and the walks were recorded as the player's and the others' own pose numbers; the
  // motorcyclist's recovery by the motorcyclist's.
  const assembled = {
    AssetVariantId: recordedSelectors(combat.ReactionSize, EntityKind.Player),
    COMBAT_MOVES: recordedSelectors(recordedCombatMoves(combat.COMBAT_MOVES), EntityKind.Player),
    MOVEMENT_MOVES: recordedSelectors(movement.MOVEMENT_MOVES, EntityKind.Player),
    EFFECT_MOVES: recordedSelectors(effects.EFFECT_MOVES, EntityKind.Player),
    RECOVERY_MOVES: recordedSelectors(
      recordedAuthoring(recovery.RECOVERY_MOVES),
      EntityKind.Motorcyclist,
    ),
  };

  assert.equal(createHash('sha256').update(JSON.stringify(assembled)).digest('hex'), PINNED);
});
