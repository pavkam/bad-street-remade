import { headbutt, spinKick, swingOpponent } from '../units/player.js';
import { bulldog } from '../units/enemies/bulldog.js';
import { businessman } from '../units/enemies/businessman.js';
import { granny } from '../units/enemies/granny.js';
import { blackBelt } from '../units/enemies/black-belt.js';
import { thug } from '../units/enemies/thug.js';
import {
  fromLeft,
  fromRight,
  marginFromRight,
  panorama,
  repeatedFromRight,
  rushFromLeft,
  rushFromRight,
  slowFromRight,
  street,
} from './engine/index.js';
import cinema from '../../assets/graphics/panoramas/cinema.png';
import ticketQueue from '../../assets/graphics/panoramas/ticket-queue.png';
import moonAlley from '../../assets/graphics/panoramas/moon-alley.png';
import popcornStand from '../../assets/graphics/panoramas/popcorn-stand.png';
import projectionBooth from '../../assets/graphics/panoramas/projection-booth.png';
import stageDoor from '../../assets/graphics/panoramas/stage-door.png';
import toStrip from '../../assets/graphics/panoramas/to-strip.png';

/**
 * The Ritz at double length: the sixth street as the game plays it. A box office with a sold-out
 * queue, a popcorn stand and a stage door stand between the classic's blocks. The classic had no
 * fight that stopped the walk; the long street has two, at the box office and at the popcorn
 * stand, each with a restart point behind it. A Businessman from Bank Row has come for the film.
 * The classic's cast, blows and reach, with twice the time.
 */
export const longSixthStreet = street({
  units: [thug, granny, bulldog, blackBelt, businessman],
  timeLimitSeconds: 240,
  enemyReach: 64,
  fastMomentum: true,
  // Three restart points of its own: none comes in from the street before or goes on to the next.
  keepsRestartPointsToItself: true,
  attacks: { up: swingOpponent, forward: headbutt, back: spinKick },
  panorama: panorama(
    'ritz',
    cinema,
    ticketQueue,
    moonAlley,
    popcornStand,
    projectionBooth,
    stageDoor,
    toStrip,
  ),
  marks: [
    { id: 'granny-and-slow-thugs', percent: 20 },
    { id: 'first-guard', percent: 34 },
    { id: 'late-for-the-film', percent: 44 },
    { id: 'repeated-thug', percent: 53 },
    { id: 'second-guard', percent: 63 },
    { id: 'margin-thug-wave', percent: 74 },
    { id: 'black-belt-wave', percent: 96 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(thug, 'Margin thug', marginFromRight);
        yield* scene.spawn(thug, 'Rushing thug', rushFromLeft);
        yield* scene.arriveAt('granny-and-slow-thugs');
        yield* scene.spawn(granny, 'Granny', fromLeft);
        do {
          yield* scene.spawn(thug, 'Slow thug wave', slowFromRight);
        } while (yield scene.repeatThrough('first-guard'));

        yield* scene.focus('Box office guards', function* (focus) {
          yield* focus.spawn(thug, 'First box office guard', rushFromRight);
          yield* focus.spawn(thug, 'Second box office guard', rushFromLeft);
          yield focus.waitForEnemies(thug, 'Clear the box office', fromRight);
        });
      },
    },
    {
      // Forty columns before the box office guards' mark, where the camera stood for that fight.
      at: 15.77,
      timePenaltySeconds: 50,
      *play(scene) {
        yield* scene.spawn(bulldog, 'Checkpoint bulldog');
        yield* scene.spawn(granny, 'Checkpoint granny', fromRight);
        yield* scene.arriveAt('late-for-the-film');
        yield* scene.spawn(businessman, 'Businessman late for the film');
        yield* scene.arriveAt('repeated-thug');
        yield* scene.spawn(thug, 'Repeated thug', repeatedFromRight);
        yield* scene.arriveAt('second-guard');
        yield* scene.focus('Popcorn stand guard', function* (focus) {
          const guard = yield* focus.spawn(blackBelt, 'Popcorn stand guard');

          yield focus.defeated(guard);
        });
      },
    },
    {
      // Forty columns before the Black Belt's mark.
      at: 45.05,
      timePenaltySeconds: 100,
      *play(scene) {
        yield* scene.spawn(bulldog, 'Stage door bulldog');
        yield* scene.spawn(granny, 'Stage door granny', fromRight);
        yield scene.waitPast('margin-thug-wave');
        do {
          yield* scene.spawn(thug, 'Margin thug wave', marginFromRight);
        } while (yield scene.repeatThrough('black-belt-wave'));

        yield* scene.spawn(blackBelt, 'Black Belt');
        // Thugs keep arriving for as long as the black belt is alive.
        do {
          yield* scene.spawn(thug, 'Thug beside the black belt', repeatedFromRight);
        } while (yield scene.repeatWhileEnemiesRemain(blackBelt, 'Black Belt reinforcements'));

        scene.triggerEnemyTimeouts();
      },
    },
  ],
});
