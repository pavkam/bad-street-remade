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

/**
 * The Plaza, after the gym: the last street of the route. A stand-in: the scenery is borrowed from
 * other streets and the cast is the old one, until the hotel and its guests are drawn.
 */
export const thePlaza = street({
  units: [thug, blackBelt, bruiser, biker, dribbler],
  timeLimitSeconds: 160,
  enemyReach: 64,
  fastMomentum: true,
  attacks: { up: jumpKick, forward: bodySlam, upForward: jumpKick, back: dustKick },
  panorama: panorama('the-plaza', sunsetBridge, cinema, maskShop, brownstones),
  marks: [
    { id: 'black-belt', percent: 31.3 },
    { id: 'bruiser-fight', percent: 50 },
    { id: 'biker-wave', percent: 70 },
    { id: 'last-fight', percent: 90 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(thug, 'Opening rush', rushFromRight);
        yield* scene.spawn(thug, 'Margin thug', marginFromRight);
        yield* scene.arriveAt('black-belt');
        yield* scene.spawn(blackBelt, 'Patrolling black belt', patrolling);
        yield* scene.arriveAt('bruiser-fight');
        yield* scene.focus('Bruiser checkpoint guard', function* (focus) {
          const guard = yield* focus.spawn(bruiser, 'Bruiser checkpoint guard');

          yield focus.defeated(guard);
        });
      },
    },
    {
      at: 27.27,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.spawn(thug, 'Checkpoint thug', repeatedFromRight);
        yield scene.waitPast('biker-wave');
        do {
          yield* scene.spawn(biker, 'Biker wave');
        } while (yield scene.repeatThrough('last-fight'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(dribbler, 'Last dribbler');
        yield* scene.spawn(bruiser, 'Last bruiser');
      },
    },
  ],
  // The street before this one has a third restart point. Entered there, the game plays this
  // street from its opening with that point's 40 seconds off the clock.
  unlistedRestartPoint: { timePenaltySeconds: 40 },
});
