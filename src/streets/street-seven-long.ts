import { punchCombo, slap, spinKick } from '../units/player.js';
import { bruiser } from '../units/enemies/bruiser.js';
import { bulldog } from '../units/enemies/bulldog.js';
import { gorilla } from '../units/enemies/gorilla.js';
import { granny } from '../units/enemies/granny.js';
import { pimp } from '../units/enemies/pimp.js';
import { streetGirl } from '../units/enemies/street-girl.js';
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
import carCrusher from '../../assets/graphics/panoramas/car-crusher.png';
import breakerYard from '../../assets/graphics/panoramas/breaker-yard.png';
import hubcapFence from '../../assets/graphics/panoramas/hubcap-fence.png';
import potMagnet from '../../assets/graphics/panoramas/pot-magnet.png';
import scrapOffice from '../../assets/graphics/panoramas/scrap-office.png';
import tyreShop from '../../assets/graphics/panoramas/tyre-shop.png';
import exhaustHeap from '../../assets/graphics/panoramas/exhaust-heap.png';
import toFair from '../../assets/graphics/panoramas/to-fair.png';

/**
 * The scrapyard at double length: the seventh street as the game plays it. A car crusher, a fence
 * of hubcaps, the yard's office and a heap of exhausts stand between the classic's blocks. The dog
 * the fence warns of is loose. The classic's cast, blows, reach and its gorilla guard, with twice
 * the time and a Bruiser guarding the office.
 */
// A girl and her Pimp have strayed in from the Strip, the street before.
export const longSeventhStreet = street({
  units: [granny, thug, gorilla, shorty, bruiser, bulldog, pimp, streetGirl],
  timeLimitSeconds: 260,
  enemyReach: 64,
  fastMomentum: true,
  // Three restart points of its own: none comes in from the street before or goes on to the next.
  keepsRestartPointsToItself: true,
  attacks: { up: punchCombo, forward: slap, back: spinKick },
  panorama: panorama(
    'scrapyard',
    junkCars,
    carCrusher,
    breakerYard,
    hubcapFence,
    potMagnet,
    scrapOffice,
    tyreShop,
    exhaustHeap,
    toFair,
  ),
  marks: [
    { id: 'opening-thug-wave', percent: 20 },
    { id: 'first-guard', percent: 34 },
    { id: 'junkyard-dog', percent: 44 },
    { id: 'office-thugs', percent: 53 },
    { id: 'second-guard', percent: 63 },
    { id: 'second-thug-wave', percent: 76 },
    { id: 'closing-gorilla', percent: 96 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(granny, 'Opening granny', fromRight);
        yield* scene.spawn(granny, 'Second opening granny', fromLeft);
        yield* scene.arriveAt('opening-thug-wave');
        do {
          yield* scene.spawn(thug, 'Slow thug wave', slowFromRight);
        } while (yield scene.repeatThrough('first-guard'));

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
      // Forty columns before the gorilla's mark, where the camera stood for that fight.
      at: 19.93,
      timePenaltySeconds: 50,
      *play(scene) {
        yield* scene.spawn(shorty, 'Checkpoint shorty');
        yield* scene.spawn(granny, 'Checkpoint granny', fromRight);
        yield* scene.arriveAt('junkyard-dog');
        yield* scene.spawn(bulldog, 'Junkyard dog');
        yield* scene.spawn(thug, 'Thug behind the dog', slowFromRight);
        yield* scene.arriveAt('office-thugs', bulldog);
        yield* scene.spawn(thug, 'Thug from the office', marginFromRight);
        yield* scene.spawn(streetGirl, 'Girl strayed from the Strip', fromLeft);
        yield* scene.arriveAt('second-guard');
        yield* scene.focus('Office Bruiser', function* (focus) {
          const guard = yield* focus.spawn(bruiser, 'Office Bruiser');

          yield focus.defeated(guard);
        });
      },
    },
    {
      // Forty columns before the Bruiser's mark.
      at: 48.95,
      timePenaltySeconds: 110,
      *play(scene) {
        yield* scene.spawn(shorty, 'Shorty among the tyres');
        yield* scene.spawn(pimp, 'Pimp come looking for her');
        yield* scene.arriveAt('second-thug-wave');
        do {
          yield* scene.spawn(thug, 'Slow thug wave', slowFromRight);
        } while (yield scene.repeatThrough('closing-gorilla'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(gorilla, 'Closing gorilla', patrolling);
        yield* scene.spawn(thug, 'Closing thug', slowFromRight);
        yield* scene.spawn(granny, 'Closing granny', fromLeft);
      },
    },
  ],
});
