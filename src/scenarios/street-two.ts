import { gorilla } from '../game/actors/gorilla/spawn.js';
import { granny } from '../game/actors/granny/spawn.js';
import { mafioso } from '../game/actors/mafioso/spawn.js';
import { scalper } from '../game/actors/scalper/spawn.js';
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
  // World units (before the margin) within which enemies act on the player.
  // The second and third streets engage from 60 units.
  enemyReach: 60,
  fastMomentum: false,
  strikes: { family: 'repeated', sweep: true },
  panorama: 'brick-rowhouses',
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(mafioso, 'First mafioso', fromRight);
        yield scene.spawn(granny, 'Opening granny', fromRight);
        yield* arriveAt(scene, patrolWave);
        do {
          yield scene.spawn(mafioso, 'Patrol wave', patrolFromRight);
        } while (yield scene.repeatThrough(rushingMafioso));

        scene.triggerEnemyTimeouts();
        yield scene.spawn(mafioso, 'Rushing mafioso', rushFromRight);
        yield* arriveAt(scene, scalperPatrol);
        yield scene.spawn(mafioso, 'Scalper escort', rushFromRight);
        yield scene.spawn(scalper, 'Scalper patrol', patrolling);
        yield scene.waitPast(returningPatrol);
        scene.triggerEnemyTimeouts(mafioso, fromRight);
        yield scene.spawn(mafioso, 'Returning patrol', patrolFromRight);
        yield* arriveAt(scene, checkpointApproach);
        yield scene.spawn(mafioso, 'Checkpoint approach', rushFromRight);
        yield* arriveAt(scene, gorillaFight);
        yield* fightCheckpointGuard(scene, gorilla, {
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
        yield scene.spawn(mafioso, 'Opening rush', rushFromRight);
        yield scene.spawn(mafioso, 'Crossing patrol', patrolFromLeft);
        yield* arriveAt(scene, crossingPair);
        yield scene.spawn(mafioso, 'Returning mafioso', fromLeft);
        yield scene.spawn(mafioso, 'Second rush', rushFromRight);
        yield* arriveAt(scene, scalperWave);
        yield scene.spawn(scalper, 'Scalper');
        do {
          yield scene.spawn(mafioso, 'Mafioso wave', rushFromRight);
        } while (yield scene.repeatThrough(lastGorilla));

        scene.triggerEnemyTimeouts();
        yield scene.spawn(mafioso, 'Final rush', rushFromRight);
        yield scene.spawn(gorilla, 'Last gorilla');
        yield scene.waitForEnemies(gorilla, 'Clear the gorilla');
        scene.triggerEnemyTimeouts();
      },
    },
  ],
});
