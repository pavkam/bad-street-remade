import { gorilla } from '../game/actors/gorilla/gorilla.js';
import { granny } from '../game/actors/granny/granny.js';
import { mafioso } from '../game/actors/mafioso/mafioso.js';
import { scalper } from '../game/actors/scalper/scalper.js';
import { fightCheckpointGuard } from './checkpoint-fight.js';
import {
  arriveAt,
  fromLeft,
  fromRight,
  patrolFromLeft,
  patrolFromRight,
  patrolling,
  rushFromRight,
  street,
} from '../street.js';

const patrolWave = 33.78;
const rushingMafioso = 40.54;
const scalperPatrol = 47.3;
const returningPatrol = 54.05;
const checkpointApproach = 60.81;
const gorillaFight = 68.92;
const crossingPair = 74.32;
const scalperWave = 84.46;
const lastGorilla = 94.59;

export const secondStreet = street({
  id: 2,
  nextId: 3,
  timeLimitSeconds: 150,
  enemyReach: 60,
  strikes: { family: 'repeated', sweep: true },
  panorama: 'brick-rowhouses',
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(mafioso.cast, 'First mafioso', fromRight);
        yield scene.spawn(granny.cast, 'Opening granny', fromRight);
        yield* arriveAt(scene, patrolWave);
        do {
          yield scene.spawn(mafioso.cast, 'Patrol wave', patrolFromRight);
        } while (yield scene.repeatThrough(rushingMafioso));

        scene.triggerEnemyTimeouts();
        yield scene.spawn(mafioso.cast, 'Rushing mafioso', rushFromRight);
        yield* arriveAt(scene, scalperPatrol);
        yield scene.spawn(mafioso.cast, 'Scalper escort', rushFromRight);
        yield scene.spawn(scalper.cast, 'Scalper patrol', patrolling);
        yield scene.waitPast(returningPatrol);
        scene.triggerEnemyTimeouts(mafioso.cast, fromRight);
        yield scene.spawn(mafioso.cast, 'Returning patrol', patrolFromRight);
        yield* arriveAt(scene, checkpointApproach);
        yield scene.spawn(mafioso.cast, 'Checkpoint approach', rushFromRight);
        yield* arriveAt(scene, gorillaFight);
        yield* fightCheckpointGuard(scene, gorilla.cast, {
          guard: 'Checkpoint gorilla',
          cleared: 'Clear the gorilla',
        });
        scene.resumeAtNextCheckpoint();
      },
    },
    {
      at: 41.89,
      timePenaltySeconds: 30,
      *play(scene) {
        scene.triggerEnemyTimeouts();
        yield scene.spawn(mafioso.cast, 'Opening rush', rushFromRight);
        yield scene.spawn(mafioso.cast, 'Crossing patrol', patrolFromLeft);
        yield* arriveAt(scene, crossingPair);
        yield scene.spawn(mafioso.cast, 'Returning mafioso', fromLeft);
        yield scene.spawn(mafioso.cast, 'Second rush', rushFromRight);
        yield* arriveAt(scene, scalperWave);
        yield scene.spawn(scalper.cast, 'Scalper');
        do {
          yield scene.spawn(mafioso.cast, 'Mafioso wave', rushFromRight);
        } while (yield scene.repeatThrough(lastGorilla));

        scene.triggerEnemyTimeouts();
        yield scene.spawn(mafioso.cast, 'Final rush', rushFromRight);
        yield scene.spawn(gorilla.cast, 'Last gorilla');
        yield scene.waitForEnemies(gorilla.cast, 'Clear the gorilla');
        scene.triggerEnemyTimeouts();
      },
    },
  ],
});
