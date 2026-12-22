import { kneeDrive, risingLowBlow, spinKick } from '../units/player.js';
import { bulldog } from '../units/enemies/bulldog.js';
import { granny } from '../units/enemies/granny.js';
import { blackBelt } from '../units/enemies/black-belt.js';
import { businessman } from '../units/enemies/businessman.js';
import { thug } from '../units/enemies/thug.js';
import { shorty } from '../units/enemies/shorty.js';
import {
  fromLeft,
  fromRight,
  marginFromRight,
  panorama,
  patrolling,
  repeatedFromRight,
  street,
} from './engine/index.js';
import noodleBar from '../../assets/graphics/panoramas/noodle-bar.png';
import dumplingCart from '../../assets/graphics/panoramas/dumpling-cart.png';
import lanterns from '../../assets/graphics/panoramas/lanterns.png';
import fortuneTeller from '../../assets/graphics/panoramas/fortune-teller.png';
import maskShop from '../../assets/graphics/panoramas/mask-shop.png';
import teaHouse from '../../assets/graphics/panoramas/tea-house.png';
import dojo from '../../assets/graphics/panoramas/dojo.png';
import gongShop from '../../assets/graphics/panoramas/gong-shop.png';
import toBingo from '../../assets/graphics/panoramas/to-bingo.png';

/**
 * The noodle bars at double length: the eighth street as the game plays it. A dumpling cart, a
 * fortune teller, a tea house and a gong shop stand between the classic's blocks. The classic's
 * cast, blows, reach and its two Black Belt guards, with twice the time and a bulldog loose by the
 * tea house.
 */
export const longEighthStreet = street({
  units: [blackBelt, thug, bulldog, granny, shorty, businessman],
  timeLimitSeconds: 280,
  enemyReach: 64,
  fastMomentum: true,
  // Three restart points of its own: none comes in from the street before or goes on to the next.
  keepsRestartPointsToItself: true,
  attacks: { up: risingLowBlow, forward: kneeDrive, back: spinKick },
  panorama: panorama(
    'noodle-bars',
    noodleBar,
    dumplingCart,
    lanterns,
    fortuneTeller,
    maskShop,
    teaHouse,
    dojo,
    gongShop,
    toBingo,
  ),
  marks: [
    { id: 'bulldog-ambush', percent: 14 },
    { id: 'granny-and-repeated-thugs', percent: 20 },
    { id: 'first-guard', percent: 30 },
    { id: 'repeated-thug', percent: 46 },
    { id: 'second-guard', percent: 61 },
    { id: 'tea-house-dog', percent: 72 },
    { id: 'last-thug-wave', percent: 80 },
    { id: 'black-belt-trio', percent: 94 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(blackBelt, 'Opening black belt');
        yield* scene.spawn(thug, 'Margin thug', marginFromRight);
        yield scene.waitPast('bulldog-ambush');
        scene.triggerEnemyTimeouts(thug, fromRight);
        yield* scene.spawn(bulldog, 'Bulldog ambush');
        yield* scene.arriveAt('granny-and-repeated-thugs');
        yield* scene.spawn(granny, 'Granny', fromLeft);
        do {
          yield* scene.spawn(thug, 'Repeated thug wave', repeatedFromRight);
        } while (yield scene.repeatThrough('first-guard'));

        yield* scene.focus('Checkpoint black belt', function* (focus) {
          yield* focus.spawn(blackBelt, 'Checkpoint black belt', patrolling);
          // Grannies keep arriving for as long as the black belt is alive.
          do {
            yield* focus.spawn(granny, 'Granny reinforcement', fromRight);
          } while (yield focus.repeatWhileEnemiesRemain(blackBelt, 'Black Belt reinforcements'));

          focus.triggerEnemyTimeouts();
        });
      },
    },
    {
      // Forty columns before the first Black Belt's mark, where the camera stood for that fight.
      at: 18.05,
      timePenaltySeconds: 55,
      *play(scene) {
        do {
          yield* scene.spawn(blackBelt, 'Black Belt wave');
        } while (yield scene.repeatThrough('repeated-thug'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(thug, 'Repeated thug', repeatedFromRight);
        do {
          yield* scene.spawn(blackBelt, 'Second black belt wave');
        } while (yield scene.repeatThrough('second-guard'));

        scene.triggerEnemyTimeouts();
        yield* scene.focus('Patrolling Black Belt guard', function* (focus) {
          yield* focus.spawn(blackBelt, 'Patrolling Black Belt guard', patrolling);
          yield* focus.spawn(blackBelt, 'Second Black Belt guard');
          yield focus.waitForEnemies(blackBelt, 'Clear the black belts');
        });
      },
    },
    {
      // Forty columns before the pair's mark.
      at: 49.11,
      timePenaltySeconds: 120,
      *play(scene) {
        yield* scene.spawn(shorty, 'Final shorty');
        yield* scene.arriveAt('tea-house-dog');
        yield* scene.spawn(bulldog, 'Bulldog by the tea house');
        yield* scene.spawn(businessman, 'Businessman at lunch');
        yield* scene.arriveAt('last-thug-wave', bulldog);
        do {
          yield* scene.spawn(thug, 'Repeated thug wave', repeatedFromRight);
        } while (yield scene.repeatThrough('black-belt-trio'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(blackBelt, 'First patrolling black belt', patrolling);
        yield* scene.spawn(blackBelt, 'Second patrolling black belt', patrolling);
        yield* scene.spawn(blackBelt, 'Third patrolling black belt', patrolling);
      },
    },
  ],
});
