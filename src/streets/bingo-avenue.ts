import { turningKnee, uppercut } from '../units/player.js';
import { bulldog } from '../units/enemies/bulldog.js';
import { bruiser } from '../units/enemies/bruiser.js';
import { granny } from '../units/enemies/granny.js';
import { oldMan } from '../units/enemies/old-man.js';
import { cat } from '../units/enemies/cat.js';
import { catLady } from '../units/enemies/cat-lady.js';
import { thug } from '../units/enemies/thug.js';
import { shorty } from '../units/enemies/shorty.js';
import {
  fromLeft,
  fromRight,
  marginFromRight,
  panorama,
  patrolling,
  rushFromLeft,
  slowFromRight,
  street,
} from './engine/index.js';
import laundromat from '../../assets/graphics/panoramas/laundromat.png';
import clothesline from '../../assets/graphics/panoramas/clothesline.png';
import parkBench from '../../assets/graphics/panoramas/park-bench.png';
import snackCart from '../../assets/graphics/panoramas/snack-cart.png';
import fireEscape from '../../assets/graphics/panoramas/fire-escape.png';
import toGym from '../../assets/graphics/panoramas/to-gym.png';
import zooGate from '../../assets/graphics/panoramas/zoo-gate.png';
import pizzaShop from '../../assets/graphics/panoramas/pizza-shop.png';
import duckMural from '../../assets/graphics/panoramas/duck-mural.png';
import brownstones from '../../assets/graphics/panoramas/brownstones.png';

/**
 * Bingo Avenue, between the noodle bars and the gym, where the old man strolls and the cat lady
 * chases her cat. A street of double length: three stretches, two restart points and twice the
 * time. Its scenery is still borrowed from other streets until the bingo hall is drawn.
 */
export const bingoAvenue = street({
  units: [granny, bulldog, thug, shorty, bruiser, oldMan, cat, catLady],
  timeLimitSeconds: 300,
  enemyReach: 64,
  fastMomentum: true,
  // Street eight has three restart points too: a life lost as it clears must not skip two stretches here.
  ignoresCarriedRestartPoint: true,
  attacks: { up: uppercut, forward: turningKnee },
  panorama: panorama(
    'bingo-avenue',
    laundromat,
    clothesline,
    parkBench,
    zooGate,
    snackCart,
    fireEscape,
    pizzaShop,
    duckMural,
    brownstones,
    toGym,
  ),
  marks: [
    { id: 'bulldog', percent: 15.5 },
    { id: 'shorty', percent: 24 },
    { id: 'bruiser-fight', percent: 33 },
    { id: 'two-grannies', percent: 44 },
    { id: 'dog-walk', percent: 53 },
    { id: 'second-bruiser-fight', percent: 63 },
    { id: 'slow-thugs', percent: 74 },
    { id: 'last-shorty', percent: 89 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(granny, 'Opening granny', fromRight);
        yield* scene.spawn(oldMan, 'Strolling old man', fromLeft);
        yield* scene.arriveAt('bulldog');
        yield* scene.spawn(bulldog, 'Bulldog');
        yield* scene.spawn(thug, 'Margin thug', marginFromRight);
        yield* scene.arriveAt('shorty');
        yield* scene.spawn(shorty, 'Shorty', patrolling);
        yield* scene.spawn(thug, 'Thug from behind', rushFromLeft);
        yield* scene.arriveAt('bruiser-fight');
        yield* scene.focus('Bruiser checkpoint guard', function* (focus) {
          const guard = yield* focus.spawn(bruiser, 'Bruiser checkpoint guard');

          yield focus.defeated(guard);
        });
      },
    },
    {
      // Forty columns before the Bruiser's mark, where the camera stood for that fight.
      at: 19.45,
      timePenaltySeconds: 60,
      *play(scene) {
        yield* scene.spawn(cat, 'Runaway cat');
        yield* scene.spawn(catLady, 'Cat lady', fromRight);
        yield scene.waitPast('two-grannies');
        yield* scene.spawn(granny, 'Granny', fromRight);
        yield* scene.spawn(granny, 'Second granny', fromLeft);
        yield* scene.arriveAt('dog-walk');
        yield* scene.spawn(oldMan, 'Old man out again', fromLeft);
        yield* scene.spawn(bulldog, 'Loose bulldog');
        yield* scene.arriveAt('second-bruiser-fight');
        yield* scene.focus('Second Bruiser checkpoint guard', function* (focus) {
          const guard = yield* focus.spawn(bruiser, 'Second Bruiser checkpoint guard');

          yield focus.defeated(guard);
        });
      },
    },
    {
      // Forty columns before the second Bruiser's mark.
      at: 49.49,
      timePenaltySeconds: 130,
      *play(scene) {
        yield* scene.spawn(thug, 'Thug after the Bruiser', marginFromRight);
        yield* scene.spawn(oldMan, 'Old man on his way home', fromRight);
        yield scene.waitPast('slow-thugs');
        do {
          yield* scene.spawn(thug, 'Slow thug wave', slowFromRight);
        } while (yield scene.repeatThrough('last-shorty'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(shorty, 'Last shorty');
        yield* scene.spawn(bulldog, 'Last bulldog');
      },
    },
  ],
});
