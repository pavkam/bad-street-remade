import { useMode } from '../../adapters/session-probe.mjs';
import { projectedFromPixels } from '../../adapters/recorded/projected.mjs';
import {
  recordedInteractionFar,
  setInteractionFar,
} from '../../adapters/recorded/recorded-interaction.mjs';
import { createHash } from 'node:crypto';
import { Game } from '../../../dist/game/game.js';
import { Facing, UnitDirection } from '../../../dist/units/facing.js';
import { SpawnPreset } from '../../adapters/recorded/kind-numbers.mjs';

// The names the recordings hold for the two modes that face the partner.
const RECORDED_MODES = { partner: 'linked', 'partner-bearing': 'linked-bearing' };
const MODES = [
  'forward',
  'backward',
  'partner',
  'partner-bearing',
  'attacker-direction',
  'attacker',
  'reverse',
  'left',
];
// Across the wrap of the page (the comparison turns at x = 195) and of the 512-unit world.
const POSITIONS = [0, 50, 194, 195, 196, 300, 400, 510];
const HEADINGS = [UnitDirection.Left, UnitDirection.Right];
const FACINGS = [Facing.Left, Facing.Right];

/**
 * Every way an actor's facing is chosen: each mode against each attacker heading, own heading and
 * facing, the linked actor's facing, and own and linked positions across the wraps. Records the
 * facing, heading, frame phase and the interaction distance the linked modes leave behind, hashed
 * per mode. The comparison is a table recorded from the code before the facing rules were moved.
 */
export function captureActorFacing() {
  const game = new Game({ randomInteger: () => 0 });

  useMode(game, 1);
  game.session.turn = 'first';
  game.session.active.streetId = 1;
  game.playfield.spawner.clearSlots();
  game.playfield.spawner.spawn(game.slots.at(0), game.cast.spawns[SpawnPreset.Player]);
  game.playfield.spawner.spawn(game.slots.at(1), game.cast.spawns[SpawnPreset.MafiosoFromRight]);
  game.playfield.spawner.spawn(game.slots.at(2), game.cast.spawns[SpawnPreset.MafiosoFromRight]);
  const actor = game.units.get(1);
  const state = game.slots.items[1];
  const linked = game.slots.items[2];

  actor.takePartner(linked);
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
                setInteractionFar(game.slots, -1);
                actor.face(mode);
                hash.update(
                  JSON.stringify([
                    state.facing,
                    state.direction,
                    // The recording held the frame phase: 0 when the facing change marked it, else none.
                    state.poseChanged ? '0' : 'undefined',
                    recordedInteractionFar(game.slots),
                  ]),
                );
                rows++;
              }
            }
          }
        }
      }
    }

    result[RECORDED_MODES[mode] ?? mode] = { rows, digest: hash.digest('hex') };
  }

  return result;
}
