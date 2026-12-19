import { recordedKeys, recordedName } from '../../adapters/recorded/names.mjs';
// What the game is assembled from, by name: its kinds, the spawns, the role of each kind and the hits.
// Serves game-numbering.json. The poses are in pose-tables.json.
import { game } from '../../../dist/game/game.js';
import { SpawnBehavior } from '../../../dist/units/action.js';
import { standIn } from '../../adapters/street-units.mjs';
import { simulationSteps } from '../../../dist/timing.js';
import { FAMILIES } from '../../../dist/units/families.js';
import { UnitKind } from '../../adapters/recorded/kinds.mjs';
import { rolesOf, unitSpawns } from '../../adapters/shipped.mjs';
import { recordedHit, SHIPPED_HITS } from '../../adapters/shipped-hits.mjs';

// The recording names each authored timeout by its duration in simulation steps.
function recordedTimeout(_key, value) {
  if (value?.timeoutMilliseconds === undefined) {
    return recordedName(value);
  }

  const { timeoutMilliseconds, ...fields } = value;

  return { ...fields, timeoutFrames: simulationSteps(timeoutMilliseconds) };
}

const plain = (value) => JSON.parse(JSON.stringify(recordedKeys(value), recordedTimeout));

// This fixture predates the grab hook. Measure its effect on each live kind.
function recordedRoles() {
  const match = game();
  const roles = rolesOf(FAMILIES);

  for (const [kind, role] of Object.entries(roles)) {
    const unit = standIn(match, undefined, kind);
    let answered = false;

    unit.whenGrabbed({
      launch({ kind, behavior }) {
        answered = kind === UnitKind.SpeechBubble && behavior === SpawnBehavior.NiceDogBubble;

        return true;
      },
    });
    role.attributes = { ...role.attributes, answersHoldWithBubble: answered };
  }

  return roles;
}

export function captureGameNumbering() {
  return {
    kinds: plain(UnitKind),
    spawns: plain(unitSpawns),
    roles: plain(recordedRoles()),
    hits: plain(
      Object.fromEntries(
        Object.entries(SHIPPED_HITS).map(([name, hit]) => [name, recordedHit(hit)]),
      ),
    ),
  };
}
