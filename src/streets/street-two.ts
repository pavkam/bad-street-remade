import { liftStrike, repeatedStrike, sweep } from '../units/player.js';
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
  street,
} from './engine/index.js';
import streetPicture from '../../assets/graphics/panoramas/street-2.png';

export const secondStreet = street({
  units: [mafioso, granny, scalper, gorilla],
  timeLimitSeconds: 150,
  enemyReach: 60,
  attacks: { up: repeatedStrike, forward: liftStrike, back: sweep },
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
        yield* scene.spawn(mafioso, 'First mafioso', fromRight);
        yield* scene.spawn(granny, 'Opening granny', fromRight);
        yield* scene.arriveAt('patrol-wave');
        do {
          yield* scene.spawn(mafioso, 'Patrol wave', patrolFromRight);
        } while (yield scene.repeatThrough('rushing-mafioso'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(mafioso, 'Rushing mafioso', rushFromRight);
        yield* scene.arriveAt('scalper-patrol');
        yield* scene.spawn(mafioso, 'Scalper escort', rushFromRight);
        yield* scene.spawn(scalper, 'Scalper patrol', patrolling);
        yield scene.waitPast('returning-patrol');
        scene.triggerEnemyTimeouts(mafioso, fromRight);
        yield* scene.spawn(mafioso, 'Returning patrol', patrolFromRight);
        yield* scene.arriveAt('checkpoint-approach');
        yield* scene.spawn(mafioso, 'Checkpoint approach', rushFromRight);
        yield* scene.arriveAt('gorilla-fight');
        yield* scene.focus('Checkpoint gorilla', function* (focus) {
          const guard = yield* focus.spawn(gorilla, 'Checkpoint gorilla');

          yield focus.defeated(guard);
        });
      },
    },
    {
      at: 41.89,
      timePenaltySeconds: 30,
      *play(scene) {
        scene.triggerEnemyTimeouts();
        yield* scene.spawn(mafioso, 'Opening rush', rushFromRight);
        yield* scene.spawn(mafioso, 'Crossing patrol', patrolFromLeft);
        yield* scene.arriveAt('crossing-pair');
        yield* scene.spawn(mafioso, 'Returning mafioso', fromLeft);
        yield* scene.spawn(mafioso, 'Second rush', rushFromRight);
        yield* scene.arriveAt('scalper-wave');
        yield* scene.spawn(scalper, 'Scalper');
        do {
          yield* scene.spawn(mafioso, 'Mafioso wave', rushFromRight);
        } while (yield scene.repeatThrough('last-gorilla'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(mafioso, 'Final rush', rushFromRight);
        yield* scene.spawn(gorilla, 'Last gorilla');
        yield scene.waitForEnemies(gorilla, 'Clear the gorilla');
        scene.triggerEnemyTimeouts();
      },
    },
  ],
});
