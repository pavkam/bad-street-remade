import { bodySlam, dustKick, jumpKick } from '../units/player.js';
import { biker } from '../units/enemies/biker.js';
import { blackBelt } from '../units/enemies/black-belt.js';
import { bruiser } from '../units/enemies/bruiser.js';
import { dribbler } from '../units/enemies/dribbler.js';
import { thug } from '../units/enemies/thug.js';
import {
  marginFromRight,
  panorama,
  patrolling,
  repeatedFromRight,
  rushFromRight,
  street,
} from './engine/index.js';
import sunsetBridge from '../../assets/graphics/panoramas/sunset-bridge.png';
import cinema from '../../assets/graphics/panoramas/cinema.png';
import maskShop from '../../assets/graphics/panoramas/mask-shop.png';
import brownstones from '../../assets/graphics/panoramas/brownstones.png';
import crownShutters from '../../assets/graphics/panoramas/crown-shutters.png';
import boxingGym from '../../assets/graphics/panoramas/boxing-gym.png';
import elStairs from '../../assets/graphics/panoramas/el-stairs.png';

/**
 * The Plaza, after the gym: the last street of the route, and of double length: three stretches,
 * two restart points and twice the time. Its scenery is still borrowed from other streets until
 * the hotel is drawn.
 */
export const thePlaza = street({
  units: [thug, blackBelt, bruiser, biker, dribbler],
  timeLimitSeconds: 320,
  enemyReach: 64,
  fastMomentum: true,
  // Three restart points of its own: none comes in from the street before or goes on to the next.
  keepsRestartPointsToItself: true,
  attacks: { up: jumpKick, forward: bodySlam, upForward: jumpKick, back: dustKick },
  panorama: panorama(
    'the-plaza',
    sunsetBridge,
    cinema,
    crownShutters,
    maskShop,
    boxingGym,
    elStairs,
    brownstones,
  ),
  marks: [
    { id: 'black-belt', percent: 16 },
    { id: 'dribbler', percent: 25 },
    { id: 'bruiser-fight', percent: 33 },
    { id: 'biker-wave', percent: 43 },
    { id: 'bikers-gone', percent: 53 },
    { id: 'black-belt-fight', percent: 63 },
    { id: 'second-biker-wave', percent: 73 },
    { id: 'last-fight', percent: 89 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(thug, 'Opening rush', rushFromRight);
        yield* scene.spawn(thug, 'Margin thug', marginFromRight);
        yield* scene.arriveAt('black-belt');
        yield* scene.spawn(blackBelt, 'Patrolling black belt', patrolling);
        yield* scene.arriveAt('dribbler');
        yield* scene.spawn(dribbler, 'Dribbler');
        yield* scene.spawn(thug, 'Thug with the dribbler', marginFromRight);
        yield* scene.arriveAt('bruiser-fight');
        yield* scene.focus('Bruiser checkpoint guard', function* (focus) {
          const guard = yield* focus.spawn(bruiser, 'Bruiser checkpoint guard');

          yield focus.defeated(guard);
        });
      },
    },
    {
      // Forty columns before the Bruiser's mark, where the camera stood for that fight.
      at: 19.67,
      timePenaltySeconds: 60,
      *play(scene) {
        yield* scene.spawn(thug, 'Checkpoint thug', repeatedFromRight);
        yield scene.waitPast('biker-wave');
        do {
          yield* scene.spawn(biker, 'Biker wave');
        } while (yield scene.repeatThrough('bikers-gone'));

        yield* scene.arriveAt('black-belt-fight');
        yield* scene.focus('Black Belt checkpoint guard', function* (focus) {
          const guard = yield* focus.spawn(blackBelt, 'Black Belt checkpoint guard');

          yield focus.defeated(guard);
        });
      },
    },
    {
      // Forty columns before the Black Belt's mark.
      at: 49.67,
      timePenaltySeconds: 130,
      *play(scene) {
        yield* scene.spawn(dribbler, 'Dribbler after the Black Belt');
        yield* scene.spawn(thug, 'Thug after the Black Belt', marginFromRight);
        yield scene.waitPast('second-biker-wave');
        do {
          yield* scene.spawn(biker, 'Second biker wave');
        } while (yield scene.repeatThrough('last-fight'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(dribbler, 'Last dribbler');
        yield* scene.spawn(bruiser, 'Last bruiser');
      },
    },
  ],
});
