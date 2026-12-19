import { kneeDrive, swingOpponent } from '../units/player.js';
import { bruiser } from '../units/enemies/bruiser.js';
import { gorilla } from '../units/enemies/gorilla.js';
import { granny } from '../units/enemies/granny.js';
import { thug } from '../units/enemies/thug.js';
import { shorty } from '../units/enemies/shorty.js';
import {
  fromLeft,
  fromRight,
  marginFromRight,
  panorama,
  patrolling,
  slowFromRight,
  street,
} from './engine/index.js';
import junkCars from '../../assets/graphics/panoramas/junk-cars.png';
import breakerYard from '../../assets/graphics/panoramas/breaker-yard.png';
import potMagnet from '../../assets/graphics/panoramas/pot-magnet.png';
import tyreShop from '../../assets/graphics/panoramas/tyre-shop.png';
import toFair from '../../assets/graphics/panoramas/to-fair.png';

export const seventhStreet = street({
  units: [granny, thug, gorilla, shorty, bruiser],
  timeLimitSeconds: 130,
  enemyReach: 64,
  fastMomentum: true,
  attacks: { up: swingOpponent, forward: kneeDrive },
  panorama: panorama('street-7', junkCars, breakerYard, potMagnet, tyreShop, toFair),
  marks: [
    { id: 'opening-thug-wave', percent: 40.54 },
    { id: 'gorilla-fight', percent: 68.92 },
    { id: 'second-thug-wave', percent: 81.08 },
    { id: 'closing-gorilla', percent: 97.3 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(granny, 'Opening granny', fromRight);
        yield* scene.spawn(granny, 'Second opening granny', fromLeft);
        yield* scene.arriveAt('opening-thug-wave');
        do {
          yield* scene.spawn(thug, 'Slow thug wave', slowFromRight);
        } while (yield scene.repeatThrough('gorilla-fight'));

        yield* scene.focus('Checkpoint gorilla', function* (focus) {
          yield* focus.spawn(gorilla, 'Checkpoint gorilla', patrolling);
          // Thugs keep arriving for as long as the gorilla is alive.
          do {
            yield* focus.spawn(thug, 'Margin thug', marginFromRight);
          } while (yield focus.repeatWhileEnemiesRemain(gorilla, 'Gorilla reinforcements'));

          focus.triggerEnemyTimeouts();
        });
      },
    },
    {
      at: 41.89,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.spawn(shorty, 'Checkpoint shorty');
        yield* scene.spawn(granny, 'Checkpoint granny', fromRight);
        yield* scene.arriveAt('second-thug-wave');
        do {
          yield* scene.spawn(thug, 'Slow thug wave', slowFromRight);
        } while (yield scene.repeatThrough('closing-gorilla'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(gorilla, 'Closing gorilla', patrolling);
        yield* scene.spawn(bruiser, 'Closing bruiser');
        yield* scene.spawn(granny, 'Closing granny', fromLeft);
      },
    },
  ],
});
