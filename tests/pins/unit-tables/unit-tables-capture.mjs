// What the game is assembled from, by name: the spawns, the role of each kind and the hits.
// Serves unit-tables.json. The poses are in pose-tables.json.
import { FAMILIES } from '../../../dist/units/families.js';
import { rolesOf, unitSpawns } from '../../adapters/shipped.mjs';
import { SHIPPED_HITS } from '../../adapters/shipped-hits.mjs';

const plain = (value) => JSON.parse(JSON.stringify(value));

export function captureUnitTables() {
  return { spawns: plain(unitSpawns), roles: plain(rolesOf(FAMILIES)), hits: plain(SHIPPED_HITS) };
}
