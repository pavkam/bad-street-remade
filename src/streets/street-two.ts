import { kneeDrive, spinKick, swingOpponent } from '../units/player.js';
import { gorilla } from '../units/enemies/gorilla.js';
import { granny } from '../units/enemies/granny.js';
import { thug } from '../units/enemies/thug.js';
import { shorty } from '../units/enemies/shorty.js';
import {
  fromLeft,
  fromRight,
  panorama,
  patrolFromLeft,
  patrolFromRight,
  patrolling,
  rushFromRight,
  street,
} from './engine/index.js';
import parkBench from '../../assets/graphics/panoramas/park-bench.png';
import zooGate from '../../assets/graphics/panoramas/zoo-gate.png';
import bentBars from '../../assets/graphics/panoramas/bent-bars.png';
import snackCart from '../../assets/graphics/panoramas/snack-cart.png';
import toWash from '../../assets/graphics/panoramas/to-wash.png';

export const secondStreet = street({
  units: [thug, granny, shorty, gorilla],
  timeLimitSeconds: 150,
  enemyReach: 60,
  attacks: { up: swingOpponent, forward: kneeDrive, back: spinKick },
  panorama: panorama('street-2', parkBench, zooGate, bentBars, snackCart, toWash),
  marks: [
    { id: 'patrol-wave', percent: 33.78 },
    { id: 'rushing-thug', percent: 40.54 },
    { id: 'shorty-patrol', percent: 47.3 },
    { id: 'returning-patrol', percent: 54.05 },
    { id: 'checkpoint-approach', percent: 60.81 },
    { id: 'gorilla-fight', percent: 68.92 },
    { id: 'crossing-pair', percent: 74.32 },
    { id: 'shorty-wave', percent: 84.46 },
    { id: 'last-gorilla', percent: 94.59 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(thug, 'First thug', fromRight);
        yield* scene.spawn(granny, 'Opening granny', fromRight);
        yield* scene.arriveAt('patrol-wave');
        do {
          yield* scene.spawn(thug, 'Patrol wave', patrolFromRight);
        } while (yield scene.repeatThrough('rushing-thug'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(thug, 'Rushing thug', rushFromRight);
        yield* scene.arriveAt('shorty-patrol');
        yield* scene.spawn(thug, 'Shorty escort', rushFromRight);
        yield* scene.spawn(shorty, 'Shorty patrol', patrolling);
        yield scene.waitPast('returning-patrol');
        scene.triggerEnemyTimeouts(thug, fromRight);
        yield* scene.spawn(thug, 'Returning patrol', patrolFromRight);
        yield* scene.arriveAt('checkpoint-approach');
        yield* scene.spawn(thug, 'Checkpoint approach', rushFromRight);
        yield* scene.arriveAt('gorilla-fight');
        yield* scene.focus('Checkpoint gorilla', function* (focus) {
          const guard = yield* focus.spawn(gorilla, 'Checkpoint gorilla');

          yield focus.defeated(guard);
        });
      },
    },
    {
      at: 41.89,
      timePenaltySeconds: 30,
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
