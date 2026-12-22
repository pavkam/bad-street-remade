import { risingLowBlow, spinKick, turningKnee } from '../units/player.js';
import { bulldog } from '../units/enemies/bulldog.js';
import { granny } from '../units/enemies/granny.js';
import { blackBelt } from '../units/enemies/black-belt.js';
import { thug } from '../units/enemies/thug.js';
import { shorty } from '../units/enemies/shorty.js';
import {
  fromLeft,
  fromRight,
  panorama,
  patrolFromRight,
  rushFromLeft,
  rushFromRight,
  slowFromLeft,
  slowFromRight,
  street,
} from './engine/index.js';
import laundromat from '../../assets/graphics/panoramas/laundromat.png';
import dryCleaner from '../../assets/graphics/panoramas/dry-cleaner.png';
import lostSocks from '../../assets/graphics/panoramas/lost-socks.png';
import soapAlley from '../../assets/graphics/panoramas/soap-alley.png';
import duckMural from '../../assets/graphics/panoramas/duck-mural.png';
import tailor from '../../assets/graphics/panoramas/tailor.png';
import spinDryers from '../../assets/graphics/panoramas/spin-dryers.png';
import sockStall from '../../assets/graphics/panoramas/sock-stall.png';
import toDocks from '../../assets/graphics/panoramas/to-docks.png';

/**
 * The laundromat block at double length: the third street as the game plays it. A dry cleaner, an
 * alley full of foam, a tailor and a stall of single socks stand between the classic's blocks. The
 * classic's cast, blows, reach and its two guards, with twice the time and a Shorty walking a
 * bulldog on the last stretch.
 */
export const longThirdStreet = street({
  units: [thug, shorty, granny, bulldog, blackBelt],
  timeLimitSeconds: 300,
  enemyReach: 60,
  // Three restart points of its own: none comes in from the street before or goes on to the next.
  keepsRestartPointsToItself: true,
  attacks: { up: risingLowBlow, forward: turningKnee, back: spinKick },
  panorama: panorama(
    'laundromat-block',
    laundromat,
    dryCleaner,
    lostSocks,
    soapAlley,
    duckMural,
    tailor,
    spinDryers,
    sockStall,
    toDocks,
  ),
  marks: [
    { id: 'shorty-pair', percent: 14 },
    { id: 'granny-patrol', percent: 19 },
    { id: 'returning-granny', percent: 24 },
    { id: 'first-guard', percent: 30 },
    { id: 'bulldog-patrol', percent: 37 },
    { id: 'rushing-thug', percent: 42 },
    { id: 'granny-pair', percent: 48 },
    { id: 'shorty-and-bulldog', percent: 54 },
    { id: 'second-guard', percent: 61 },
    { id: 'dog-walk', percent: 72 },
    { id: 'thug-wave', percent: 80 },
    { id: 'final-black-belt', percent: 91 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(thug, 'First rushing thug', rushFromRight);
        yield* scene.spawn(thug, 'Second rushing thug', rushFromLeft);
        yield* scene.arriveAt('shorty-pair');
        yield* scene.spawn(shorty, 'Shorty');
        yield* scene.spawn(thug, 'Shorty escort', rushFromRight);
        yield* scene.arriveAt('granny-patrol');
        yield* scene.spawn(thug, 'Patrol', patrolFromRight);
        yield* scene.spawn(granny, 'Granny with patrol', fromRight);
        yield* scene.arriveAt('returning-granny');
        yield* scene.spawn(granny, 'Returning granny', fromLeft);
        yield* scene.spawn(thug, 'Granny escort', fromRight);
        yield* scene.arriveAt('first-guard');
        yield* scene.focus('First checkpoint guard', function* (focus) {
          yield* focus.spawn(thug, 'First checkpoint guard', rushFromRight);
          yield* focus.spawn(thug, 'Second checkpoint guard', rushFromLeft);
          yield focus.waitForEnemies(thug, 'Clear the left facing thug', fromRight);
        });
      },
    },
    {
      // Forty columns before the first guards' mark, where the camera stood for that fight.
      at: 18.05,
      timePenaltySeconds: 60,
      *play(scene) {
        yield* scene.spawn(thug, 'Checkpoint rush', rushFromRight);
        yield* scene.spawn(bulldog, 'Bulldog');
        yield* scene.arriveAt('bulldog-patrol');
        yield* scene.spawn(thug, 'Patrol', patrolFromRight);
        yield* scene.spawn(bulldog, 'Patrol bulldog');
        yield* scene.arriveAt('rushing-thug', bulldog);
        yield* scene.spawn(thug, 'Rushing thug', slowFromRight);
        yield* scene.arriveAt('granny-pair');
        yield* scene.spawn(granny, 'Granny', fromRight);
        yield* scene.spawn(thug, 'Granny escort', patrolFromRight);
        yield* scene.arriveAt('shorty-and-bulldog');
        yield* scene.spawn(shorty, 'Shorty');
        yield* scene.spawn(bulldog, 'Bulldog with shorty');
        yield* scene.arriveAt('second-guard', bulldog);
        yield* scene.focus('Black Belt checkpoint guard', function* (focus) {
          const guard = yield* focus.spawn(blackBelt, 'Black Belt checkpoint guard');

          yield focus.defeated(guard);
        });
      },
    },
    {
      // Forty columns before the Black Belt's mark.
      at: 49.11,
      timePenaltySeconds: 130,
      *play(scene) {
        scene.triggerEnemyTimeouts();
        yield* scene.spawn(thug, 'First thug', fromRight);
        yield* scene.spawn(thug, 'Slow approach', slowFromLeft);
        yield* scene.spawn(granny, 'Granny', fromLeft);
        yield* scene.arriveAt('dog-walk');
        yield* scene.spawn(shorty, 'Shorty walking the dog');
        yield* scene.spawn(bulldog, 'Walked bulldog');
        yield* scene.arriveAt('thug-wave', bulldog);
        do {
          yield* scene.spawn(thug, 'Thug wave', rushFromRight);
        } while (yield scene.repeatThrough('final-black-belt'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(granny, 'Returning granny', fromLeft);
        yield* scene.spawn(blackBelt, 'Final black belt');
      },
    },
  ],
});
