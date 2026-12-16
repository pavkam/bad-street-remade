// The original kept two scratch bytes beside the entity table: the edges of the hurt extent the last
// hit test looked at, and (the far one) the last facing comparison. Its code reads them only in the
// routines that write them, so the game keeps no such fields; the pins and recordings still hold
// them, so this shadows them from the same results: after a hit test, the hurt extent the geometry
// states; after a facing towards the linked actor, the comparison face() makes (a comparison origin
// of 390 and a bearing of 66 world units, as actors/actor.ts).
import { Actor } from '../../../dist/game/actors/actor.js';
import { EntityGeometry } from '../../../dist/game/entities/geometry.js';
import { EntityPool } from '../../../dist/game/entities/pool.js';
import { Facing } from '../../../dist/game/entities/motion-rules.js';
import { worldCoordinate } from '../../../dist/game/world/projection.js';
import { recordedInteraction } from './projected.mjs';

const COMPARISON_ORIGIN = 390;
const LINKED_BEARING_DISTANCE = 66;
const shadows = new WeakMap();

function shadowOf(pool) {
  let shadow = shadows.get(pool);

  if (shadow === undefined) {
    shadow = { near: 0, far: 0 };
    shadows.set(pool, shadow);
  }

  return shadow;
}

const hitTest = EntityGeometry.prototype.overlapsEntityInteractionHorizontally;

EntityGeometry.prototype.overlapsEntityInteractionHorizontally = function (
  entity,
  candidate,
  reach,
) {
  const result = hitTest.call(this, entity, candidate, reach);
  const extent = this.hurtExtentOf(candidate);
  const shadow = shadowOf(this.entities);

  shadow.near = extent.low;
  shadow.far = extent.high;

  return result;
};

const face = Actor.prototype.face;

Actor.prototype.face = function (mode, ...rest) {
  // The comparison reads positions that facing does not change, so it can be taken first.
  if (mode === 'linked' || mode === 'linked-bearing') {
    const { linked } = this.state;
    const targetX =
      mode === 'linked-bearing'
        ? worldCoordinate(
            linked.seen.projectedX +
              (linked.facing === Facing.Right ? LINKED_BEARING_DISTANCE : -LINKED_BEARING_DISTANCE),
          )
        : linked.seen.projectedX;

    shadowOf(this.game.entities).far = worldCoordinate(targetX - COMPARISON_ORIGIN);
  }

  return face.call(this, mode, ...rest);
};

const reset = EntityPool.prototype.resetForNewSession;

EntityPool.prototype.resetForNewSession = function () {
  reset.call(this);
  Object.assign(shadowOf(this), { near: 0, far: 0 });
};

/** The recorded near scratch byte (the hurt extent's low edge, a pixel byte). */
export const recordedInteractionNear = (pool) => recordedInteraction(shadowOf(pool).near);

/** The recorded far scratch byte (the hurt extent's high edge or the facing comparison). */
export const recordedInteractionFar = (pool) => recordedInteraction(shadowOf(pool).far);

/** A test marks the far byte, as the pins do with -1, to see whether a call sets it. */
export function setInteractionFar(pool, units) {
  shadowOf(pool).far = units;
}
