import { earClap, spinKick, twoHandedPunch } from '../units/player.js';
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
  rushFromRight,
  slowFromRight,
  street,
} from './engine/index.js';
import bingoHall from '../../assets/graphics/panoramas/bingo-hall.png';
import knittingShop from '../../assets/graphics/panoramas/knitting-shop.png';
import teaRooms from '../../assets/graphics/panoramas/tea-rooms.png';
import chemist from '../../assets/graphics/panoramas/chemist.png';
import catFlapHouse from '../../assets/graphics/panoramas/cat-flap-house.png';
import allotmentFence from '../../assets/graphics/panoramas/allotment-fence.png';
import mobilityShop from '../../assets/graphics/panoramas/mobility-shop.png';
import bandstand from '../../assets/graphics/panoramas/bandstand.png';
import busShelter from '../../assets/graphics/panoramas/bus-shelter.png';
import toGym from '../../assets/graphics/panoramas/to-gym.png';

/**
 * Bingo Avenue, between the noodle bars and the gym, where the old man strolls and the cat lady
 * chases her cat. A street of double length: three stretches, two restart points and twice the
 * time. A sleepy street on a sunny afternoon: the bingo hall, a wool shop, tea rooms, a
 * chemist, a house of cat flaps, an allotment, a bandstand and a bus that is late.
 */
export const bingoAvenue = street({
  units: [granny, bulldog, thug, shorty, bruiser, oldMan, cat, catLady],
  timeLimitSeconds: 300,
  enemyReach: 64,
  fastMomentum: true,
  // Three restart points of its own: none comes in from the street before or goes on to the next.
  keepsRestartPointsToItself: true,
  attacks: { up: earClap, forward: twoHandedPunch, back: spinKick },
  panorama: panorama(
    'bingo-avenue',
    bingoHall,
    knittingShop,
    teaRooms,
    chemist,
    catFlapHouse,
    allotmentFence,
    mobilityShop,
    bandstand,
    busShelter,
    toGym,
  ),
  marks: [
    { id: 'bulldog', percent: 15.5 },
    { id: 'shorty', percent: 24 },
    { id: 'corner-fight', percent: 33 },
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
        yield* scene.arriveAt('corner-fight');
        yield* scene.focus('Corner thugs', function* (focus) {
          yield* focus.spawn(thug, 'First corner thug', rushFromRight);
          yield* focus.spawn(thug, 'Second corner thug', rushFromLeft);
          yield focus.waitForEnemies(thug, 'Clear the corner', fromRight);
        });
      },
    },
    {
      // Forty columns before the corner fight's mark, where the camera stood for that fight.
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
