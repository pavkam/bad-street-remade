import pictures from 'badstr:pictures:./pictures/pebble';
import { SpawnBehavior, type Starts } from 'badstr/units/action.js';
import { hit } from 'badstr/units/hit.js';
import { Impact } from 'badstr/units/impact.js';
import { UnitSize } from 'badstr/units/unit-size.js';
import { companion } from 'badstr/units/declaration.js';
import { projectile } from 'badstr/units/projectiles/projectile.js';
import { step } from 'badstr/units/shared/frames.js';

declare module 'badstr/units/action.js' {
  /** The pebble's way of entering that only this enemy knows. */
  interface FamilyBehaviors {
    tumble: true;
  }
}

/** A way of entering that only this enemy knows: the pebble tumbles on the way. */
export const TUMBLE = 'tumble' as const;

const PEBBLE_BODY = { near: 0, far: 20, floor: 0, ceiling: 36 };

/** The pebble the Lurker throws: it flies at the player, or tumbles on the way. */
export const pebble = companion({
  pictures,
  name: 'pebble',
  hits: { pebble: hit(Impact.Combination, { height: 20, near: 0, far: 20, damage: 1 }) },
  attributes: { size: UnitSize.Prop, health: 1 },
  poses: { Flying: { anchor: 10, hurt: PEBBLE_BODY }, Tumbling: { anchor: 10, hurt: PEBBLE_BODY } },
  unit: ({ poses, hits }) => {
    const moves = {
      pebble: {
        flight: step(poses.Flying, { unitsPerSecond: 180 }),
        hit: hits.pebble,
      },
      tumblingPebble: {
        flight: step(poses.Tumbling, { unitsPerSecond: 180 }),
        hit: hits.pebble,
      },
    };

    return (game, state) => {
      const base = projectile(game, state);

      const starts: Starts = {
        [SpawnBehavior.Default]: () => actor.flyUntilHit(moves.pebble),
        [TUMBLE]: () => actor.flyUntilHit(moves.tumblingPebble),
      };
      const actor = Object.assign(base, { starts });

      return actor;
    };
  },
});
