import { fatty } from '../game/actors/fatty/fatty.js';
import { gorilla } from '../game/actors/gorilla/gorilla.js';
import { granny } from '../game/actors/granny/granny.js';
import { mafioso } from '../game/actors/mafioso/mafioso.js';
import { scalper } from '../game/actors/scalper/scalper.js';
import {
  arriveAt,
  fromLeft,
  fromRight,
  marginFromRight,
  patrolling,
  slowFromRight,
  street,
} from '../street.js';

const openingMafiosoWave = 40.54;
const gorillaFight = 68.92;
const secondMafiosoWave = 81.08;
const closingGorilla = 97.3;

export const seventhStreet = street({
  id: 7,
  nextId: 9,
  timeLimitSeconds: 130,
  enemyReach: 64,
  fastMomentum: true,
  strikes: { family: 'repeated', sweep: false },
  panorama: 'brick-rowhouses',
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(granny.cast, 'Opening granny', fromRight);
        yield scene.spawn(granny.cast, 'Second opening granny', fromLeft);
        yield* arriveAt(scene, openingMafiosoWave);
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
        scene.resumeAtNextCheckpoint();
      },
    },
    {
      at: 41.89,
      timePenaltySeconds: 30,
      *play(scene) {
        yield scene.spawn(scalper.cast, 'Checkpoint scalper');
        yield scene.spawn(granny.cast, 'Checkpoint granny', fromRight);
        yield* arriveAt(scene, secondMafiosoWave);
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
