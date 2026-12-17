import { LiftStrike, RepeatedStrike } from '../units/player/actions/index.js';
import { fatty } from '../units/enemies/fatty.js';
import { gorilla } from '../units/enemies/gorilla.js';
import { granny } from '../units/enemies/granny.js';
import { mafioso } from '../units/enemies/mafioso.js';
import { scalper } from '../units/enemies/scalper.js';
import { fromLeft, fromRight, marginFromRight, patrolling, slowFromRight } from './entry.js';
import streetPicture from '../../assets/graphics/panoramas/street-7.png';
import { Street } from './street.js';

export const seventhStreet = new Street({
  id: 7,
  nextId: 9,
  timeLimitSeconds: 130,
  enemyReach: 64,
  fastMomentum: true,
  attacks: { up: RepeatedStrike, forward: LiftStrike },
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
        yield* scene.spawn(granny.cast, 'Opening granny', fromRight);
        yield* scene.spawn(granny.cast, 'Second opening granny', fromLeft);
        yield* scene.arriveAt('opening-mafioso-wave');
        do {
          yield* scene.spawn(mafioso.cast, 'Slow mafioso wave', slowFromRight);
        } while (yield scene.repeatThrough('gorilla-fight'));

        yield* scene.focus('Checkpoint gorilla', function* (focus) {
          yield* focus.spawn(gorilla.cast, 'Checkpoint gorilla', patrolling);
          // Mafiosi keep arriving for as long as the gorilla is alive.
          do {
            yield* focus.spawn(mafioso.cast, 'Margin mafioso', marginFromRight);
          } while (yield focus.repeatWhileEnemiesRemain(gorilla.cast, 'Gorilla reinforcements'));

          focus.triggerEnemyTimeouts();
        });
      },
    },
    {
      at: 41.89,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.spawn(scalper.cast, 'Checkpoint scalper');
        yield* scene.spawn(granny.cast, 'Checkpoint granny', fromRight);
        yield* scene.arriveAt('second-mafioso-wave');
        do {
          yield* scene.spawn(mafioso.cast, 'Slow mafioso wave', slowFromRight);
        } while (yield scene.repeatThrough('closing-gorilla'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(gorilla.cast, 'Closing gorilla', patrolling);
        yield* scene.spawn(fatty.cast, 'Closing fatty');
        yield* scene.spawn(granny.cast, 'Closing granny', fromLeft);
      },
    },
  ],
});
