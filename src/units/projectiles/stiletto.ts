import { UnitSize } from '../unit-size.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { projectile } from './projectile.js';
import type { ActionSelection } from '../action.js';
import { companion } from '../declaration.js';
import { hit } from '../hit.js';
import { Impact } from '../impact.js';
import { step } from '../shared/frames.js';

/** How fast it flies, in world units per second. */
const FLIGHT_SPEED = 270;

/** A shoe with a heel like a nail, thrown by one of the girls: it flies straight until it hits the player or leaves the screen. */
export const stiletto = companion({
  name: 'stiletto',
  attributes: { size: UnitSize.Prop },
  hits: { heel: hit(Impact.Combination, { height: 20, near: 0, far: 20, damage: 1 }) },
  poses: {
    ThrownStiletto: {
      frames: ['thrown-stiletto-tilted'],
      durationMs: 220,
      loop: true,
      picture: 'street-girl/thrown-stiletto',
      anchor: 24,
      hurt: UNTOUCHABLE,
      bottomInset: 16,
    },
  },
  unit: ({ poses, hits }) => {
    const flight = {
      flight: step(poses.ThrownStiletto, { unitsPerSecond: FLIGHT_SPEED }),
      hit: hits.heel,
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
