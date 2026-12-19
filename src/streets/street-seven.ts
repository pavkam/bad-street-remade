import { liftStrike, repeatedStrike } from '../units/player.js';
import { fatty } from '../units/enemies/fatty.js';
import { gorilla } from '../units/enemies/gorilla.js';
import { granny } from '../units/enemies/granny.js';
import { mafioso } from '../units/enemies/mafioso.js';
import { scalper } from '../units/enemies/scalper.js';
import {
  fromLeft,
  fromRight,
  marginFromRight,
  patrolling,
  slowFromRight,
  street,
} from './engine/index.js';
import streetPicture from '../../assets/graphics/panoramas/street-7.png';

export const seventhStreet = street({
  units: [granny, mafioso, gorilla, scalper, fatty],
  timeLimitSeconds: 130,
  enemyReach: 64,
  fastMomentum: true,
  attacks: { up: repeatedStrike, forward: liftStrike },
  panorama: streetPicture,
  marks: [
    { id: 'opening-mafioso-wave', percent: 40.54 },
    { id: 'gorilla-fight', percent: 68.92 },
    { id: 'second-mafioso-wave', percent: 81.08 },
    { id: 'closing-gorilla', percent: 97.3 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(granny, 'Opening granny', fromRight);
        yield* scene.spawn(granny, 'Second opening granny', fromLeft);
        yield* scene.arriveAt('opening-mafioso-wave');
        do {
          yield* scene.spawn(mafioso, 'Slow mafioso wave', slowFromRight);
        } while (yield scene.repeatThrough('gorilla-fight'));

        yield* scene.focus('Checkpoint gorilla', function* (focus) {
          yield* focus.spawn(gorilla, 'Checkpoint gorilla', patrolling);
          // Mafiosi keep arriving for as long as the gorilla is alive.
          do {
            yield* focus.spawn(mafioso, 'Margin mafioso', marginFromRight);
          } while (yield focus.repeatWhileEnemiesRemain(gorilla, 'Gorilla reinforcements'));

          focus.triggerEnemyTimeouts();
        });
      },
    },
    {
      at: 41.89,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.spawn(scalper, 'Checkpoint scalper');
        yield* scene.spawn(granny, 'Checkpoint granny', fromRight);
        yield* scene.arriveAt('second-mafioso-wave');
        do {
          yield* scene.spawn(mafioso, 'Slow mafioso wave', slowFromRight);
        } while (yield scene.repeatThrough('closing-gorilla'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(gorilla, 'Closing gorilla', patrolling);
        yield* scene.spawn(fatty, 'Closing fatty');
        yield* scene.spawn(granny, 'Closing granny', fromLeft);
      },
    },
  ],
});
