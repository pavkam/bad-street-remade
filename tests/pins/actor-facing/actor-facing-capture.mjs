import { projectedFromPixels } from '../../adapters/recorded/projected.mjs';
import {
  recordedInteractionFar,
  setInteractionFar,
} from '../../adapters/recorded/recorded-interaction.mjs';
import { createHash } from 'node:crypto';
import { GameComponents } from '../../../dist/game/components.js';
import { ActorDirection, Facing } from '../../../dist/game/entities/motion-rules.js';
import { SpawnPreset } from '../../../dist/game/entities/spawn-presets.js';

const MODES = [
  'forward',
  'backward',
  'linked',
  'linked-bearing',
  'attacker-direction',
  'attacker',
  'reverse',
  'left',
];
// Across the wrap of the page (the comparison turns at x = 195) and of the 512-unit world.
const POSITIONS = [0, 50, 194, 195, 196, 300, 400, 510];
const HEADINGS = [ActorDirection.Left, ActorDirection.Right];
const FACINGS = [Facing.Left, Facing.Right];

/**
 * Every way an actor's facing is chosen: each mode against each attacker heading, own heading and
 * facing, the linked actor's facing, and own and linked positions across the wraps. Records the
 * facing, heading, frame phase and the interaction distance the linked modes leave behind, hashed
 * per mode. The comparison is a table recorded from the code before the facing rules were moved.
 */
export function captureActorFacing() {
  const game = new GameComponents(() => 0);

  game.session.mode = { kind: 'players', count: 1 };
  game.session.activePlayerOrdinal = 1;
  game.session.active.streetId = 1;
  game.entityAssets.resetEntityPool();
  game.entityAssets.initializeEntityFromDescriptor(game.entities.slot(0), SpawnPreset.Player);
  game.entityAssets.initializeEntityFromDescriptor(
    game.entities.slot(1),
    SpawnPreset.MafiosoFromRight,
  );
  game.entityAssets.initializeEntityFromDescriptor(
    game.entities.slot(2),
    SpawnPreset.MafiosoFromRight,
  );
  const actor = game.actors.get(1);
  const state = game.entities.items[1];
  const linked = game.entities.items[2];

  actor.linkedTo(linked);
  const result = {};

  for (const mode of MODES) {
    const hash = createHash('sha256');
    let rows = 0;

    for (const blowDirection of HEADINGS) {
      for (const direction of HEADINGS) {
        for (const facing of FACINGS) {
          for (const linkedFacing of FACINGS) {
            for (const own of POSITIONS) {
              for (const other of POSITIONS) {
                state.blow.direction = blowDirection;
                state.direction = direction;
                state.facing = facing;
                state.seen.projectedX = projectedFromPixels(own);
                state.poseChanged = false;
                linked.facing = linkedFacing;
                linked.seen.projectedX = projectedFromPixels(other);
                setInteractionFar(game.entities, -1);
                actor.face(mode);
                hash.update(
                  JSON.stringify([
                    state.facing,
                    state.direction,
                    // The recording held the frame phase: 0 when the facing change marked it, else none.
                    state.poseChanged ? '0' : 'undefined',
                    recordedInteractionFar(game.entities),
                  ]),
                );
                rows++;
              }
            }
          }
        }
      }
    }

    result[mode] = { rows, digest: hash.digest('hex') };
  }

  return result;
}
