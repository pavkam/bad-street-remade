import { kneeDrive, spinKick, swingOpponent } from '../units/player.js';
import { gorilla } from '../units/enemies/gorilla.js';
import { granny } from '../units/enemies/granny.js';
import { oldMan } from '../units/enemies/old-man.js';
import { thug } from '../units/enemies/thug.js';
import { shorty } from '../units/enemies/shorty.js';
import {
  fromLeft,
  fromRight,
  panorama,
  patrolFromLeft,
  patrolFromRight,
  patrolling,
  rushFromLeft,
  rushFromRight,
  street,
} from './engine/index.js';
import parkBench from '../../assets/graphics/panoramas/park-bench.png';
import chessTables from '../../assets/graphics/panoramas/chess-tables.png';
import duckPond from '../../assets/graphics/panoramas/duck-pond.png';
import zooGate from '../../assets/graphics/panoramas/zoo-gate.png';
import bentBars from '../../assets/graphics/panoramas/bent-bars.png';
import monkeyHouse from '../../assets/graphics/panoramas/monkey-house.png';
import snackCart from '../../assets/graphics/panoramas/snack-cart.png';
import iceCreamVan from '../../assets/graphics/panoramas/ice-cream-van.png';
import toWash from '../../assets/graphics/panoramas/to-wash.png';

/**
 * The park and the zoo at double length: the second street as the game plays it. Chess tables and
 * a duck pond come before the zoo gate, a monkey house after the bent bars and an ice-cream van
 * before the way out. The Old man, whose cane hangs on a chair by the chess tables, takes his
 * stroll here: he is nobody to hit. The classic's cast, blows and reach, with twice the time, a
 * guard at the zoo gate and the escaped gorilla at the bent bars.
 */
export const longSecondStreet = street({
  units: [thug, granny, shorty, gorilla, oldMan],
  timeLimitSeconds: 300,
  enemyReach: 60,
  // Three restart points of its own: none comes in from the street before or goes on to the next.
  keepsRestartPointsToItself: true,
  attacks: { up: swingOpponent, forward: kneeDrive, back: spinKick },
  panorama: panorama(
    'park-and-zoo',
    parkBench,
    chessTables,
    duckPond,
    zooGate,
    bentBars,
    monkeyHouse,
    snackCart,
    iceCreamVan,
    toWash,
  ),
  marks: [
    { id: 'patrol-wave', percent: 17 },
    { id: 'rushing-thug', percent: 22 },
    { id: 'shorty-patrol', percent: 28 },
    { id: 'first-guard', percent: 35 },
    { id: 'returning-patrol', percent: 44 },
    { id: 'checkpoint-approach', percent: 53 },
    { id: 'second-guard', percent: 64 },
    { id: 'crossing-pair', percent: 73 },
    { id: 'shorty-wave', percent: 83 },
    { id: 'last-gorilla', percent: 94 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(thug, 'First thug', fromRight);
        yield* scene.spawn(oldMan, 'Old man from the chess tables', fromRight);
        yield* scene.arriveAt('patrol-wave');
        do {
          yield* scene.spawn(thug, 'Patrol wave', patrolFromRight);
        } while (yield scene.repeatThrough('rushing-thug'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(thug, 'Rushing thug', rushFromRight);
        yield* scene.spawn(granny, 'Granny by the pond', fromRight);
        yield* scene.arriveAt('shorty-patrol');
        yield* scene.spawn(thug, 'Shorty escort', rushFromRight);
        yield* scene.spawn(shorty, 'Shorty patrol', patrolling);
        yield* scene.arriveAt('first-guard');
        yield* scene.focus('Zoo gate guard', function* (focus) {
          yield* focus.spawn(thug, 'Zoo gate guard', rushFromRight);
          yield* focus.spawn(thug, 'Thug from the ticket booth', rushFromLeft);
          yield focus.waitForEnemies(thug, 'Clear the zoo gate', fromRight);
        });
      },
    },
    {
      // Forty columns before the first guard's mark, where the camera stood for that fight.
      at: 20.98,
      timePenaltySeconds: 60,
      *play(scene) {
        yield* scene.spawn(thug, 'First thug inside the zoo', fromRight);
        yield scene.waitPast('returning-patrol');
        yield* scene.spawn(thug, 'Returning patrol', patrolFromRight);
        yield* scene.spawn(oldMan, 'Old man at the zoo', fromLeft);
        yield* scene.arriveAt('checkpoint-approach');
        yield* scene.spawn(thug, 'Checkpoint approach', rushFromRight);
        yield* scene.arriveAt('second-guard');
        yield* scene.focus('Checkpoint gorilla', function* (focus) {
          const guard = yield* focus.spawn(gorilla, 'Checkpoint gorilla');

          yield focus.defeated(guard);
        });
      },
    },
    {
      // Forty columns before the gorilla's mark.
      at: 50,
      timePenaltySeconds: 130,
      *play(scene) {
        scene.triggerEnemyTimeouts();
        yield* scene.spawn(thug, 'Opening rush', rushFromRight);
        yield* scene.spawn(thug, 'Crossing patrol', patrolFromLeft);
        yield* scene.arriveAt('crossing-pair');
        yield* scene.spawn(thug, 'Returning thug', fromLeft);
        yield* scene.spawn(thug, 'Second rush', rushFromRight);
        yield* scene.arriveAt('shorty-wave');
        yield* scene.spawn(shorty, 'Shorty');
        do {
          yield* scene.spawn(thug, 'Thug wave', rushFromRight);
        } while (yield scene.repeatThrough('last-gorilla'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(thug, 'Final rush', rushFromRight);
        yield* scene.spawn(gorilla, 'Last gorilla');
        yield scene.waitForEnemies(gorilla, 'Clear the gorilla');
        scene.triggerEnemyTimeouts();
      },
    },
  ],
});
