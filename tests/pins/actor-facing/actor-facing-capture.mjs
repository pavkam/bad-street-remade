import { useMode } from '../../adapters/session-probe.mjs';
import { createHash } from 'node:crypto';
import { game as createGame } from '../../../dist/game/game.js';
import { Facing, UnitDirection } from '../../../dist/units/facing.js';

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
// Across the wrap of the page (the comparison turns at x = 390) and of the 512-unit world, in world units.
const POSITIONS = [0, 100, 388, 390, 392, 600, 800, 1020];
const HEADINGS = [UnitDirection.Left, UnitDirection.Right];
const FACINGS = [Facing.Left, Facing.Right];

/**
 * Every way an actor's facing is chosen: each mode against each attacker heading, own heading and
 * facing, the linked actor's facing, and own and linked positions across the wraps. Records the
 * facing, heading and whether the pose was marked changed, hashed per mode.
 */
export function captureActorFacing() {
  const game = createGame({ randomInteger: () => 0 });

  useMode(game, 1);
  game.session.turn = 'first';
  game.session.active.streetId = 1;
  game.playfield.spawner.clearSlots();
  game.playfield.spawner.spawn(game.slots.at(0), game.cast.spawns['player']);
  game.playfield.spawner.spawn(game.slots.at(1), game.cast.spawns['mafioso-from-right']);
  game.playfield.spawner.spawn(game.slots.at(2), game.cast.spawns['mafioso-from-right']);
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
                state.seen.projectedX = own;
                state.poseChanged = false;
                linked.facing = linkedFacing;
                linked.seen.projectedX = other;
                actor.face(mode);
                hash.update(JSON.stringify([state.facing, state.direction, state.poseChanged]));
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
