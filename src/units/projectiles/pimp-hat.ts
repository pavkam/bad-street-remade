import { UnitSize } from '../unit-size.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { projectile } from './projectile.js';
import type { ActionSelection } from '../action.js';
import { companion } from '../declaration.js';
import { hit } from '../hit.js';
import { Impact } from '../impact.js';
import { step } from '../shared/frames.js';

/** How fast it flies, in world units per second. */
const FLIGHT_SPEED = 162;

/** The pimp's wide-brimmed hat, thrown like a discus: it sails straight until it hits the player or leaves the screen. */
export const pimpHat = companion({
  name: 'pimp-hat',
  attributes: { size: UnitSize.Prop },
  hits: { hat: hit(Impact.Combination, { height: 20, near: 0, far: 20, damage: 1 }) },
  poses: {
    ThrownHat: {
      frames: ['thrown-hat-tilted'],
      durationMs: 220,
      loop: true,
      picture: 'pimp/thrown-hat',
      anchor: 24,
      hurt: UNTOUCHABLE,
      bottomInset: 16,
    },
  },
  unit: ({ poses, hits }) => {
    const flight = {
      flight: step(poses.ThrownHat, { unitsPerSecond: FLIGHT_SPEED }),
      hit: hits.hat,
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
