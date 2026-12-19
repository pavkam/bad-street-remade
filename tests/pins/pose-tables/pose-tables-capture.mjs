import { recordedName } from '../../adapters/recorded/names.mjs';
import { recordedPicture, recordedPose } from '../../adapters/recorded/sprites.mjs';
// The poses of the game, by name and in the game's own units: every sheet, the drawings shared between
// families and the geometry of a pose not yet drawn. Serves pose-tables.json.
import { sharedSheets, unitPoses } from '../../../dist/units/families.js';
import { UNINITIALIZED_POSE_GEOMETRY } from '../../../dist/geometry.js';

const plain = (value) => JSON.parse(JSON.stringify(value));

function recordedSheets(sheets) {
  return Object.fromEntries(
    Object.entries(plain(sheets)).map(([kind, sheet]) => {
      const { poses, reactions, folder } = sheet;

      for (const pose of [...Object.values(poses), ...Object.values(reactions)]) {
        if (pose.image !== undefined) {
          pose.image = recordedPicture(pose.image);
        }
      }

      return [
        recordedName(kind),
        {
          folder: recordedName(folder),
          poses: Object.fromEntries(
            Object.entries(poses).map(([name, pose]) => [recordedPose(kind, name), pose]),
          ),
          reactions,
        },
      ];
    }),
  );
}

export function capturePoseTables() {
  return {
    sheets: recordedSheets(unitPoses),
    shared: recordedSheets(sharedSheets),
    uninitialized: plain(UNINITIALIZED_POSE_GEOMETRY),
  };
}
