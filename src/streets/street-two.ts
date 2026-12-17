import { LiftStrike, RepeatedStrike, Sweep } from '../units/player/actions/index.js';
import { gorilla } from '../units/enemies/gorilla.js';
import { granny } from '../units/enemies/granny.js';
import { mafioso } from '../units/enemies/mafioso.js';
import { scalper } from '../units/enemies/scalper.js';
import {
  fromLeft,
  fromRight,
  patrolFromLeft,
  patrolFromRight,
  patrolling,
  rushFromRight,
} from './entry.js';
import streetPicture from '../../assets/graphics/panoramas/street-2.png';
import { Street } from './street.js';

export const secondStreet = new Street({
  id: 2,
  nextId: 3,
  timeLimitSeconds: 150,
  enemyReach: 60,
  attacks: { up: RepeatedStrike, forward: LiftStrike, back: Sweep },
  panorama: streetPicture,
  marks: [
    { id: 'patrol-wave', percent: 33.78 },
    { id: 'rushing-mafioso', percent: 40.54 },
    { id: 'scalper-patrol', percent: 47.3 },
    { id: 'returning-patrol', percent: 54.05 },
    { id: 'checkpoint-approach', percent: 60.81 },
    { id: 'gorilla-fight', percent: 68.92 },
    { id: 'crossing-pair', percent: 74.32 },
    { id: 'scalper-wave', percent: 84.46 },
    { id: 'last-gorilla', percent: 94.59 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(mafioso.cast, 'First mafioso', fromRight);
        yield* scene.spawn(granny.cast, 'Opening granny', fromRight);
        yield* scene.arriveAt('patrol-wave');
        do {
          yield* scene.spawn(mafioso.cast, 'Patrol wave', patrolFromRight);
        } while (yield scene.repeatThrough('rushing-mafioso'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(mafioso.cast, 'Rushing mafioso', rushFromRight);
        yield* scene.arriveAt('scalper-patrol');
        yield* scene.spawn(mafioso.cast, 'Scalper escort', rushFromRight);
        yield* scene.spawn(scalper.cast, 'Scalper patrol', patrolling);
        yield scene.waitPast('returning-patrol');
        scene.triggerEnemyTimeouts(mafioso.cast, fromRight);
        yield* scene.spawn(mafioso.cast, 'Returning patrol', patrolFromRight);
        yield* scene.arriveAt('checkpoint-approach');
        yield* scene.spawn(mafioso.cast, 'Checkpoint approach', rushFromRight);
        yield* scene.arriveAt('gorilla-fight');
        yield* scene.focus('Checkpoint gorilla', function* (focus) {
          const guard = yield* focus.spawn(gorilla.cast, 'Checkpoint gorilla');

          yield focus.defeated(guard);
        });
      },
    },
    {
      at: 41.89,
      timePenaltySeconds: 30,
      *play(scene) {
        scene.triggerEnemyTimeouts();
        yield* scene.spawn(mafioso.cast, 'Opening rush', rushFromRight);
        yield* scene.spawn(mafioso.cast, 'Crossing patrol', patrolFromLeft);
        yield* scene.arriveAt('crossing-pair');
        yield* scene.spawn(mafioso.cast, 'Returning mafioso', fromLeft);
        yield* scene.spawn(mafioso.cast, 'Second rush', rushFromRight);
        yield* scene.arriveAt('scalper-wave');
        yield* scene.spawn(scalper.cast, 'Scalper');
        do {
          yield* scene.spawn(mafioso.cast, 'Mafioso wave', rushFromRight);
        } while (yield scene.repeatThrough('last-gorilla'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(mafioso.cast, 'Final rush', rushFromRight);
        yield* scene.spawn(gorilla.cast, 'Last gorilla');
        yield scene.waitForEnemies(gorilla.cast, 'Clear the gorilla');
        scene.triggerEnemyTimeouts();
      },
    },
  ],
});
