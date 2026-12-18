// What the game is assembled from, by name: its kinds, the spawns, the role of each kind and the hits.
// Serves game-numbering.json. The poses are in pose-tables.json.
import { simulationSteps } from '../../../dist/timing.js';
import { FAMILIES } from '../../../dist/units/families.js';
import { rolesOf } from '../../../dist/units/cast.js';
import { UnitKind } from '../../../dist/units/kinds.js';
import { unitSpawns } from '../../adapters/shipped.mjs';
import { recordedHit, SHIPPED_HITS } from '../../adapters/shipped-hits.mjs';

// The recording names each authored timeout by its duration in simulation steps.
function recordedTimeout(_key, value) {
  if (value?.timeoutMilliseconds === undefined) {
    return value;
  }

  const { timeoutMilliseconds, ...fields } = value;

  return { ...fields, timeoutFrames: simulationSteps(timeoutMilliseconds) };
}

const plain = (value) => JSON.parse(JSON.stringify(value, recordedTimeout));

export function captureGameNumbering() {
  return {
    kinds: plain(UnitKind),
    spawns: plain(unitSpawns),
    roles: plain(rolesOf(FAMILIES)),
    hits: plain(
      Object.fromEntries(
        Object.entries(SHIPPED_HITS).map(([name, hit]) => [name, recordedHit(hit)]),
      ),
    ),
  };
}
