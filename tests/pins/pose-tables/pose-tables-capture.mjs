// The poses of the game, by name and in the game's own units: every sheet, the drawings shared between
// families and the geometry of a pose not yet drawn. Serves pose-tables.json.
import { sharedSheets, unitPoses } from '../../../dist/units/families.js';
import { UNINITIALIZED_POSE_GEOMETRY } from '../../../dist/units/geometry.js';

const plain = (value) => JSON.parse(JSON.stringify(value));

export function capturePoseTables() {
  return {
    sheets: plain(unitPoses),
    shared: plain(sharedSheets),
    uninitialized: plain(UNINITIALIZED_POSE_GEOMETRY),
  };
}
