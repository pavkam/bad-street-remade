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
import lostSocks from '../../assets/graphics/panoramas/lost-socks.png';
import duckMural from '../../assets/graphics/panoramas/duck-mural.png';
import spinDryers from '../../assets/graphics/panoramas/spin-dryers.png';
import toDocks from '../../assets/graphics/panoramas/to-docks.png';

export const thirdStreet = street({
  units: [thug, shorty, granny, bulldog, blackBelt],
  timeLimitSeconds: 150,
  enemyReach: 60,
  attacks: { up: risingLowBlow, forward: turningKnee, back: spinKick },
  panorama: panorama('street-3', laundromat, lostSocks, duckMural, spinDryers, toDocks),
  marks: [
    { id: 'shorty-pair', percent: 28.74 },
    { id: 'granny-patrol', percent: 34.48 },
    { id: 'returning-granny', percent: 40.23 },
    { id: 'checkpoint-guards', percent: 45.98 },
    { id: 'bulldog-patrol', percent: 57.47 },
    { id: 'rushing-thug', percent: 63.22 },
    { id: 'granny-pair', percent: 68.97 },
    { id: 'shorty-and-bulldog', percent: 74.71 },
    { id: 'black-belt-fight', percent: 80.46 },
    { id: 'final-black-belt', percent: 91.95 },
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
        yield* scene.arriveAt('checkpoint-guards');
        yield* scene.focus('First checkpoint guard', function* (focus) {
          yield* focus.spawn(thug, 'First checkpoint guard', rushFromRight);
          yield* focus.spawn(thug, 'Second checkpoint guard', rushFromLeft);
          yield focus.waitForEnemies(thug, 'Clear the left facing thug', fromRight);
        });
      },
    },
    {
      at: 22.99,
      timePenaltySeconds: 30,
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
        yield* scene.arriveAt('black-belt-fight', bulldog);
        yield* scene.focus('Black Belt checkpoint guard', function* (focus) {
          const guard = yield* focus.spawn(blackBelt, 'Black Belt checkpoint guard');

          yield focus.defeated(guard);
        });
      },
    },
    {
      at: 57.47,
      timePenaltySeconds: 40,
      *play(scene) {
        scene.triggerEnemyTimeouts();
        yield* scene.spawn(thug, 'First thug', fromRight);
        yield* scene.spawn(thug, 'Slow approach', slowFromLeft);
        yield* scene.spawn(granny, 'Granny', fromLeft);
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
