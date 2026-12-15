// Plays a cast for some updates and records what a kind does each update, so an author can see a
// jump's arc or a projectile's flight: its x and y, the pose it shows and the way it faces.
import { startCast } from './play-stage.mjs';

/**
 * One row per update for the first entity of `kind` present at that update (none once it has left):
 * `{ update, x, y, pose, facing }`, `pose` being the picture file of the pose it shows.
 */
export function traceMove({ families, cast, kind, updates, setup }) {
  const stage = startCast({ families, cast });

  setup?.(stage);
  const rows = [];

  for (let update = 0; update < updates; update++) {
    stage.update();
    const [entity] = stage.withKind(kind);

    if (entity !== undefined) {
      rows.push({
        update,
        x: entity.x,
        y: entity.y,
        pose: entity.shownPose?.image,
        facing: entity.facing,
      });
    }
  }

  return rows;
}
