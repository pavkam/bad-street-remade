import { fatty } from '../actors/fatty.js';
import { gorilla } from '../actors/gorilla.js';
import { granny } from '../actors/granny.js';
import { mafioso } from '../actors/mafioso.js';
import { scalper } from '../actors/scalper.js';
import {
  fromLeft,
  fromRight,
  marginFromRight,
  patrolling,
  slowFromRight,
} from '../actors/entry.js';
import duskBrickRowhouses from '../../assets/graphics/panoramas/dusk-brick-rowhouses.png';
import { Street } from './street.js';

const openingMafiosoWave = 40.54;
const gorillaFight = 68.92;
const secondMafiosoWave = 81.08;
const closingGorilla = 97.3;

export const seventhStreet = new Street({
  id: 7,
  nextId: 9,
  timeLimitSeconds: 130,
  enemyReach: 64,
  fastMomentum: true,
  strikes: { family: 'repeated', sweep: false },
  panorama: duskBrickRowhouses,
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(granny.cast, 'Opening granny', fromRight);
        yield scene.spawn(granny.cast, 'Second opening granny', fromLeft);
        yield* scene.arriveAt(openingMafiosoWave);
        do {
          yield scene.spawn(mafioso.cast, 'Slow mafioso wave', slowFromRight);
        } while (yield scene.repeatThrough(gorillaFight));

        scene.pauseScrolling();
        yield scene.spawn(gorilla.cast, 'Checkpoint gorilla', patrolling);
        // Mafiosi keep arriving for as long as the gorilla is alive.
        do {
          yield scene.spawn(mafioso.cast, 'Margin mafioso', marginFromRight);
        } while (yield scene.repeatWhileEnemiesRemain(gorilla.cast, 'Gorilla reinforcements'));

        scene.triggerEnemyTimeouts();
        scene.resumeScrolling();
      },
    },
    {
      at: 41.89,
      timePenaltySeconds: 30,
      *play(scene) {
        yield scene.spawn(scalper.cast, 'Checkpoint scalper');
        yield scene.spawn(granny.cast, 'Checkpoint granny', fromRight);
        yield* scene.arriveAt(secondMafiosoWave);
        do {
          yield scene.spawn(mafioso.cast, 'Slow mafioso wave', slowFromRight);
        } while (yield scene.repeatThrough(closingGorilla));

        scene.triggerEnemyTimeouts();
        yield scene.spawn(gorilla.cast, 'Closing gorilla', patrolling);
        yield scene.spawn(fatty.cast, 'Closing fatty');
        yield scene.spawn(granny.cast, 'Closing granny', fromLeft);
      },
    },
  ],
});
