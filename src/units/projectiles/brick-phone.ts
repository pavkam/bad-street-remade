import { UnitSize } from '../unit-size.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { projectile } from './projectile.js';
import type { ActionSelection } from '../action.js';
import { companion } from '../declaration.js';
import { hit } from '../hit.js';
import { Impact } from '../impact.js';
import { step } from '../shared/frames.js';

/** How fast the phone flies, in world units per second. */
const FLIGHT_SPEED = 216;

/** The brick of a phone the businessman throws: it flies straight until it hits the player or leaves the screen. */
export const brickPhone = companion({
  name: 'brick-phone',
  attributes: { size: UnitSize.Prop },
  hits: { phone: hit(Impact.Combination, { height: 20, near: 0, far: 20, damage: 1 }) },
  poses: {
    ThrownPhone: {
      frames: ['thrown-phone-tilted'],
      durationMs: 220,
      loop: true,
      picture: 'businessman/thrown-phone',
      anchor: 24,
      hurt: UNTOUCHABLE,
      bottomInset: 16,
    },
  },
  unit: ({ poses, hits }) => {
    const flight = {
      flight: step(poses.ThrownPhone, { unitsPerSecond: FLIGHT_SPEED }),
      hit: hits.phone,
    };

    return (game, state) => {
      const actor = Object.assign(projectile(game, state), {
        initialBehavior(): ActionSelection {
          return actor.flyFromStart(flight);
        },
      });

      return actor;
    };
  },
});
