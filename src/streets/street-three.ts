import { RisingStrike, Sweep, TurningStrike } from '../units/player/actions/index.js';
import { bulldog } from '../units/enemies/bulldog.js';
import { granny } from '../units/enemies/granny.js';
import { karateGuy } from '../units/enemies/karate-guy.js';
import { mafioso } from '../units/enemies/mafioso.js';
import { scalper } from '../units/enemies/scalper.js';
import {
  fromLeft,
  fromRight,
  patrolFromRight,
  rushFromLeft,
  rushFromRight,
  slowFromLeft,
  slowFromRight,
} from './entry.js';
import streetPicture from '../../assets/graphics/panoramas/street-3.png';
import { Street } from './street.js';

export const thirdStreet = new Street({
  id: 3,
  nextId: 4,
  timeLimitSeconds: 150,
  enemyReach: 60,
  attacks: { up: RisingStrike, forward: TurningStrike, back: Sweep },
  panorama: streetPicture,
  marks: [
    { id: 'scalper-pair', percent: 28.74 },
    { id: 'granny-patrol', percent: 34.48 },
    { id: 'returning-granny', percent: 40.23 },
    { id: 'checkpoint-guards', percent: 45.98 },
    { id: 'bulldog-patrol', percent: 57.47 },
    { id: 'rushing-mafioso', percent: 63.22 },
    { id: 'granny-pair', percent: 68.97 },
    { id: 'scalper-and-bulldog', percent: 74.71 },
    { id: 'karate-fight', percent: 80.46 },
    { id: 'final-karate-guy', percent: 91.95 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(mafioso.cast, 'First rushing mafioso', rushFromRight);
        yield* scene.spawn(mafioso.cast, 'Second rushing mafioso', rushFromLeft);
        yield* scene.arriveAt('scalper-pair');
        yield* scene.spawn(scalper.cast, 'Scalper');
        yield* scene.spawn(mafioso.cast, 'Scalper escort', rushFromRight);
        yield* scene.arriveAt('granny-patrol');
        yield* scene.spawn(mafioso.cast, 'Patrol', patrolFromRight);
        yield* scene.spawn(granny.cast, 'Granny with patrol', fromRight);
        yield* scene.arriveAt('returning-granny');
        yield* scene.spawn(granny.cast, 'Returning granny', fromLeft);
        yield* scene.spawn(mafioso.cast, 'Granny escort', fromRight);
        yield* scene.arriveAt('checkpoint-guards');
        yield* scene.focus('First checkpoint guard', function* (focus) {
          yield* focus.spawn(mafioso.cast, 'First checkpoint guard', rushFromRight);
          yield* focus.spawn(mafioso.cast, 'Second checkpoint guard', rushFromLeft);
          yield focus.waitForEnemies(mafioso.cast, 'Clear the left facing mafioso', fromRight);
        });
      },
    },
    {
      at: 22.99,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.spawn(mafioso.cast, 'Checkpoint rush', rushFromRight);
        yield* scene.spawn(bulldog.cast, 'Bulldog');
        yield* scene.arriveAt('bulldog-patrol');
        yield* scene.spawn(mafioso.cast, 'Patrol', patrolFromRight);
        yield* scene.spawn(bulldog.cast, 'Patrol bulldog');
        yield* scene.arriveAt('rushing-mafioso', bulldog.cast);
        yield* scene.spawn(mafioso.cast, 'Rushing mafioso', slowFromRight);
        yield* scene.arriveAt('granny-pair');
        yield* scene.spawn(granny.cast, 'Granny', fromRight);
        yield* scene.spawn(mafioso.cast, 'Granny escort', patrolFromRight);
        yield* scene.arriveAt('scalper-and-bulldog');
        yield* scene.spawn(scalper.cast, 'Scalper');
        yield* scene.spawn(bulldog.cast, 'Bulldog with scalper');
        yield* scene.arriveAt('karate-fight', bulldog.cast);
        yield* scene.focus('Karate checkpoint guard', function* (focus) {
          const guard = yield* focus.spawn(karateGuy.cast, 'Karate checkpoint guard');

          yield focus.defeated(guard);
        });
      },
    },
    {
      at: 57.47,
      timePenaltySeconds: 40,
      *play(scene) {
        scene.triggerEnemyTimeouts();
        yield* scene.spawn(mafioso.cast, 'First mafioso', fromRight);
        yield* scene.spawn(mafioso.cast, 'Slow approach', slowFromLeft);
        yield* scene.spawn(granny.cast, 'Granny', fromLeft);
        do {
          yield* scene.spawn(mafioso.cast, 'Mafioso wave', rushFromRight);
        } while (yield scene.repeatThrough('final-karate-guy'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(granny.cast, 'Returning granny', fromLeft);
        yield* scene.spawn(karateGuy.cast, 'Final karate guy');
      },
    },
  ],
});
