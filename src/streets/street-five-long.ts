import { jumpKick, piledriver, spinKick } from '../units/player.js';
import { dribbler } from '../units/enemies/dribbler.js';
import { bulldog } from '../units/enemies/bulldog.js';
import { gorilla } from '../units/enemies/gorilla.js';
import { granny } from '../units/enemies/granny.js';
import { thug } from '../units/enemies/thug.js';
import { biker } from '../units/enemies/biker.js';
import { shorty } from '../units/enemies/shorty.js';
import {
  fromLeft,
  fromRight,
  panorama,
  repeatedFromRight,
  rushFromLeft,
  slowFromRight,
  street,
} from './engine/index.js';
import sneakerWall from '../../assets/graphics/panoramas/sneaker-wall.png';
import pawnShop from '../../assets/graphics/panoramas/pawn-shop.png';
import elStairs from '../../assets/graphics/panoramas/el-stairs.png';
import subwayEntrance from '../../assets/graphics/panoramas/subway-entrance.png';
import basketballCourt from '../../assets/graphics/panoramas/basketball-court.png';
import handballWall from '../../assets/graphics/panoramas/handball-wall.png';
import motoGarage from '../../assets/graphics/panoramas/moto-garage.png';
import hoopAlley from '../../assets/graphics/panoramas/hoop-alley.png';
import toBank from '../../assets/graphics/panoramas/to-bank.png';
import filmPosters from '../../assets/graphics/panoramas/film-posters.png';

/**
 * The basketball court at double length: the fifth street as the game plays it. A pawn shop, a
 * subway entrance, a handball wall and a back lot with a bent hoop stand under the elevated line
 * between the classic's blocks. The classic's cast, blows, reach and its two guards, with twice the
 * time, a second Bruiser by the subway and one with a bulldog on the last stretch.
 */
export const longFifthStreet = street({
  units: [gorilla, thug, shorty, granny, bulldog, dribbler, biker],
  timeLimitSeconds: 300,
  enemyReach: 64,
  // Three restart points of its own: none comes in from the street before or goes on to the next.
  keepsRestartPointsToItself: true,
  attacks: { up: jumpKick, forward: piledriver, back: spinKick, upForward: jumpKick },
  panorama: panorama(
    'court',
    sneakerWall,
    pawnShop,
    elStairs,
    subwayEntrance,
    basketballCourt,
    handballWall,
    motoGarage,
    hoopAlley,
    toBank,
    filmPosters,
  ),
  marks: [
    { id: 'slow-thug-wave', percent: 12 },
    { id: 'first-guard', percent: 28 },
    { id: 'subway-dribbler', percent: 38 },
    { id: 'bulldog-and-repeated-thugs', percent: 47 },
    { id: 'second-guard', percent: 60 },
    { id: 'lot-gorilla', percent: 72 },
    { id: 'last-thug-wave', percent: 80 },
    { id: 'biker-finale', percent: 94 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(thug, 'Opening rush', rushFromLeft);
        yield* scene.spawn(thug, 'Opening thug', slowFromRight);
        yield scene.waitPast('slow-thug-wave');
        scene.triggerEnemyTimeouts(thug, fromRight);
        do {
          yield* scene.spawn(thug, 'Slow thug wave', slowFromRight);
        } while (yield scene.repeatThrough('first-guard'));

        yield* scene.focus('First checkpoint thug', function* (focus) {
          yield* focus.spawn(thug, 'First checkpoint thug', repeatedFromRight);
          yield* focus.spawn(thug, 'Second checkpoint thug', repeatedFromRight);
          yield focus.waitForEnemies(thug, 'Clear the thugs', fromRight);
          // Shorty arrives after scrolling resumes, and only then is the checkpoint earned.
        });
        yield* scene.spawn(shorty, 'Checkpoint shorty');
      },
    },
    {
      // Forty columns before the first guards' mark, where the camera stood for that fight.
      at: 19.06,
      timePenaltySeconds: 60,
      *play(scene) {
        yield* scene.spawn(granny, 'Checkpoint granny', fromLeft);
        yield scene.waitPast('subway-dribbler');
        yield* scene.spawn(dribbler, 'Dribbler by the subway');
        do {
          yield* scene.spawn(thug, 'Slow thug wave', slowFromRight);
        } while (yield scene.repeatThrough('bulldog-and-repeated-thugs'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(bulldog, 'Bulldog');
        do {
          yield* scene.spawn(thug, 'Repeated thug wave', repeatedFromRight);
        } while (yield scene.repeatThrough('second-guard'));

        yield* scene.focus('Dribbler checkpoint guard', function* (focus) {
          const guard = yield* focus.spawn(dribbler, 'Dribbler checkpoint guard');

          yield focus.defeated(guard);
        });
        // Stragglers time out and Shorty follows before the checkpoint is earned.
        scene.triggerEnemyTimeouts();
        yield* scene.spawn(shorty, 'Checkpoint shorty');
      },
    },
    {
      // Forty columns before the Dribbler's mark.
      at: 51.12,
      timePenaltySeconds: 130,
      // The last gate holds ten columns early.
      gate: 97.76,
      *play(scene) {
        yield* scene.spawn(granny, 'Final granny', fromLeft);
        yield* scene.arriveAt('lot-gorilla');
        yield* scene.spawn(gorilla, 'Gorilla in the back lot');
        yield* scene.spawn(bulldog, 'Bulldog in the back lot');
        yield* scene.arriveAt('last-thug-wave', bulldog);
        do {
          yield* scene.spawn(thug, 'Slow thug wave', slowFromRight);
        } while (yield scene.repeatThrough('biker-finale'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(biker, 'Final biker');
      },
    },
  ],
});
