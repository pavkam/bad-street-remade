import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import * as combat from '../dist/game/actors/shared/combat-moves.js';
import * as movement from '../dist/game/actors/shared/movement-moves.js';
import * as effects from '../dist/game/actors/shared/effect-moves.js';
import * as recovery from '../dist/game/actors/shared/recovery-moves.js';
import { recordedSelectors } from './adapters/recorded-selectors.mjs';

// The moves every combatant shares (reactions, walking, removal, the motorcyclist's recovery), as
// consumers saw them before they moved out of src/data/actor-animations/ and onto step().
const PINNED = '944907b6195547e365af80e4c651849667468dd7f787a944d9fc3c0605f4cf51';

test('the shared reactions assemble to exactly the values they had as separate tables', () => {
  const assembled = {
    AssetVariantId: combat.AssetVariantId,
    COMBAT_MOVES: combat.COMBAT_MOVES,
    MOVEMENT_MOVES: movement.MOVEMENT_MOVES,
    EFFECT_MOVES: effects.EFFECT_MOVES,
    RECOVERY_MOVES: recovery.RECOVERY_MOVES,
  };

  assert.equal(
    createHash('sha256')
      .update(JSON.stringify(recordedSelectors(assembled)))
      .digest('hex'),
    PINNED,
  );
});
