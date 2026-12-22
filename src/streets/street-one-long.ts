import { headbutt, punchCombo, spinKick } from '../units/player.js';
import { bulldog } from '../units/enemies/bulldog.js';
import { granny } from '../units/enemies/granny.js';
import { thug } from '../units/enemies/thug.js';
import {
  fromLeft,
  fromRight,
  panorama,
  patrolFromLeft,
  patrolFromRight,
  rushFromLeft,
  rushFromRight,
  slowFromRight,
  street,
} from './engine/index.js';
import pizzaShop from '../../assets/graphics/panoramas/pizza-shop.png';
import fireEscape from '../../assets/graphics/panoramas/fire-escape.png';
import newsstand from '../../assets/graphics/panoramas/newsstand.png';
import cornerDeli from '../../assets/graphics/panoramas/corner-deli.png';
import clothesline from '../../assets/graphics/panoramas/clothesline.png';
import barberShop from '../../assets/graphics/panoramas/barber-shop.png';
import brownstones from '../../assets/graphics/panoramas/brownstones.png';
import videoArcade from '../../assets/graphics/panoramas/video-arcade.png';
import toZoo from '../../assets/graphics/panoramas/to-zoo.png';

/**
 * The pizza block at double length: the first street as the game plays it. The classic street
 * (`street-one.ts`) is its first and last stretch; a newsstand, a deli, a barber and an arcade
 * stand between its houses, and a second guard and restart point come with the walk. The same
 * three kinds of opponent, the same blows and the same reach, with twice the time.
 */
export const longFirstStreet = street({
  units: [thug, granny, bulldog],
  timeLimitSeconds: 320,
  enemyReach: 54,
  // Three restart points of its own: none comes in from the street before or goes on to the next.
  keepsRestartPointsToItself: true,
  attacks: { up: punchCombo, forward: headbutt, back: spinKick },
  panorama: panorama(
    'pizza-block',
    pizzaShop,
    fireEscape,
    newsstand,
    cornerDeli,
    clothesline,
    barberShop,
    brownstones,
    videoArcade,
    toZoo,
  ),
  marks: [
    { id: 'reinforcements', percent: 20 },
    { id: 'granny-pair', percent: 27 },
    { id: 'first-guard', percent: 34 },
    { id: 'patrol', percent: 45 },
    { id: 'loose-dog', percent: 54 },
    { id: 'second-guard', percent: 64 },
    { id: 'returning-patrol', percent: 74 },
    { id: 'final-wave', percent: 88 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(thug, 'First opponent', fromRight);
        yield scene.waitPast('reinforcements');
        yield* scene.spawn(thug, 'Reinforcement', fromRight);
        yield* scene.arriveAt('granny-pair');
        yield* scene.spawn(thug, 'Thug with granny', fromRight);
        yield* scene.spawn(granny, 'Granny', fromRight);
        yield* scene.arriveAt('first-guard');
        yield* scene.focus('Newsstand guard', function* (focus) {
          yield* focus.spawn(thug, 'Newsstand guard', rushFromRight);
          yield focus.waitForEnemies(thug, 'Clear the newsstand', fromRight);
        });
      },
    },
    {
      // Forty columns before the first guard's mark, where the camera stood for that fight.
      at: 16.74,
      timePenaltySeconds: 60,
      *play(scene) {
        yield* scene.spawn(thug, 'First opponent after the newsstand', fromRight);
        yield scene.waitPast('patrol');
        yield* scene.spawn(thug, 'Patrol', patrolFromRight);
        yield* scene.spawn(granny, 'Granny by the deli', fromLeft);
        yield* scene.arriveAt('loose-dog');
        yield* scene.spawn(bulldog, 'Loose bulldog');
        yield* scene.spawn(thug, 'Thug after the dog', slowFromRight);
        yield* scene.arriveAt('second-guard');
        yield* scene.focus('Barber shop guard', function* (focus) {
          yield* focus.spawn(thug, 'Barber shop guard', rushFromRight);
          yield* focus.spawn(thug, 'Thug from the barber chair', rushFromLeft);
          yield focus.waitForEnemies(thug, 'Clear the barber shop', fromRight);
        });
      },
    },
    {
      // Forty columns before the second guard's mark.
      at: 46.78,
      timePenaltySeconds: 130,
      *play(scene) {
        yield* scene.spawn(thug, 'First opponent after the barber', fromRight);
        yield scene.waitPast('returning-patrol');
        yield* scene.spawn(thug, 'Returning patrol', patrolFromLeft);
        yield* scene.arriveAt('final-wave');
        yield* scene.spawn(granny, 'Granny with bulldog', fromLeft);
        yield* scene.spawn(thug, 'Thug with bulldog', fromRight);
        yield* scene.spawn(bulldog, 'Bulldog');
        yield scene.waitForEnemies(bulldog, 'Clear the bulldog');
        yield* scene.spawn(thug, 'Last opponent', slowFromRight);
      },
    },
  ],
});
