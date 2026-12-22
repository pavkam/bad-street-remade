import { risingLowBlow, turningKnee } from '../units/player.js';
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
  slowFromRight,
  street,
} from './engine/index.js';
import laundromat from '../../assets/graphics/panoramas/laundromat.png';
import clothesline from '../../assets/graphics/panoramas/clothesline.png';
import parkBench from '../../assets/graphics/panoramas/park-bench.png';
import snackCart from '../../assets/graphics/panoramas/snack-cart.png';
import fireEscape from '../../assets/graphics/panoramas/fire-escape.png';
import toGym from '../../assets/graphics/panoramas/to-gym.png';

/**
 * Bingo Avenue, between the noodle bars and the gym. A stand-in: the scenery is borrowed from other
 * streets and the cast is the old one, until the bingo hall and its patrons are drawn.
 */
export const bingoAvenue = street({
  units: [granny, bulldog, thug, shorty, bruiser, oldMan, cat, catLady],
  timeLimitSeconds: 150,
  enemyReach: 64,
  fastMomentum: true,
  attacks: { up: risingLowBlow, forward: turningKnee },
  panorama: panorama(
    'bingo-avenue',
    laundromat,
    clothesline,
    parkBench,
    snackCart,
    fireEscape,
    toGym,
  ),
  marks: [
    { id: 'bulldog', percent: 38 },
    { id: 'bruiser-fight', percent: 54 },
    { id: 'two-grannies', percent: 74 },
    { id: 'last-shorty', percent: 91 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(granny, 'Opening granny', fromRight);
        yield* scene.spawn(oldMan, 'Strolling old man', fromLeft);
        yield* scene.arriveAt('bulldog');
        yield* scene.spawn(bulldog, 'Bulldog');
        yield* scene.spawn(thug, 'Margin thug', marginFromRight);
        yield* scene.arriveAt('bruiser-fight');
        yield* scene.focus('Bruiser checkpoint guard', function* (focus) {
          const guard = yield* focus.spawn(bruiser, 'Bruiser checkpoint guard');

          yield focus.defeated(guard);
        });
      },
    },
    {
      at: 26.41,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.spawn(cat, 'Runaway cat');
        yield* scene.spawn(catLady, 'Cat lady', fromRight);
        yield scene.waitPast('two-grannies');
        yield* scene.spawn(granny, 'Granny', fromRight);
        yield* scene.spawn(oldMan, 'Old man out again', fromLeft);
        do {
          yield* scene.spawn(thug, 'Slow thug wave', slowFromRight);
        } while (yield scene.repeatThrough('last-shorty'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(shorty, 'Last shorty');
        yield* scene.spawn(bulldog, 'Last bulldog');
      },
    },
  ],
  // The street before this one has a third restart point. Entered there, the game plays this
  // street from its opening with that point's 40 seconds off the clock.
  unlistedRestartPoint: { timePenaltySeconds: 40 },
});
