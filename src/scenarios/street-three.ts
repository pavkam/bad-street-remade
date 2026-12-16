import { bulldog } from '../game/actors/bulldog/spawn.js';
import { granny } from '../game/actors/granny/spawn.js';
import { karateGuy } from '../game/actors/karate/spawn.js';
import { mafioso } from '../game/actors/mafioso/spawn.js';
import { scalper } from '../game/actors/scalper/spawn.js';
import { fightCheckpointGuard } from './checkpoint-fight.js';
import {
  arriveAt,
  fromLeft,
  fromRight,
  patrolFromRight,
  rushFromLeft,
  rushFromRight,
  slowFromLeft,
  slowFromRight,
  street,
} from '../street.js';

const scalperPair = 28.74;
const grannyPatrol = 34.48;
const returningGranny = 40.23;
const checkpointGuards = 45.98;
const bulldogPatrol = 57.47;
const rushingMafioso = 63.22;
const grannyPair = 68.97;
const scalperAndBulldog = 74.71;
const karateFight = 80.46;
const finalKarateGuy = 91.95;

export const thirdStreet = street({
  id: 3,
  nextId: 4,
  timeLimitSeconds: 150,
  // World units (before the margin) within which enemies act on the player.
  // The second and third streets engage from 60 units.
  enemyReach: 60,
  fastMomentum: false,
  strikes: { family: 'rising', sweep: true },
  panorama: 'park-fence',
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(mafioso, 'First rushing mafioso', rushFromRight);
        yield scene.spawn(mafioso, 'Second rushing mafioso', rushFromLeft);
        yield* arriveAt(scene, scalperPair);
        yield scene.spawn(scalper, 'Scalper');
        yield scene.spawn(mafioso, 'Scalper escort', rushFromRight);
        yield* arriveAt(scene, grannyPatrol);
        yield scene.spawn(mafioso, 'Patrol', patrolFromRight);
        yield scene.spawn(granny, 'Granny with patrol', fromRight);
        yield* arriveAt(scene, returningGranny);
        yield scene.spawn(granny, 'Returning granny', fromLeft);
        yield scene.spawn(mafioso, 'Granny escort', fromRight);
        yield* arriveAt(scene, checkpointGuards);
        scene.pauseScrolling();
        yield scene.spawn(mafioso, 'First checkpoint guard', rushFromRight);
        yield scene.spawn(mafioso, 'Second checkpoint guard', rushFromLeft);
        yield scene.waitForEnemies(mafioso, 'Clear the left facing mafioso', fromRight);
        scene.resumeAtNextCheckpoint();
      },
    },
    {
      at: 22.99,
      timePenaltySeconds: 30,
      *play(scene) {
        yield scene.spawn(mafioso, 'Checkpoint rush', rushFromRight);
        yield scene.spawn(bulldog, 'Bulldog');
        yield* arriveAt(scene, bulldogPatrol);
        yield scene.spawn(mafioso, 'Patrol', patrolFromRight);
        yield scene.spawn(bulldog, 'Patrol bulldog');
        yield* arriveAt(scene, rushingMafioso, bulldog);
        yield scene.spawn(mafioso, 'Rushing mafioso', slowFromRight);
        yield* arriveAt(scene, grannyPair);
        yield scene.spawn(granny, 'Granny', fromRight);
        yield scene.spawn(mafioso, 'Granny escort', patrolFromRight);
        yield* arriveAt(scene, scalperAndBulldog);
        yield scene.spawn(scalper, 'Scalper');
        yield scene.spawn(bulldog, 'Bulldog with scalper');
        yield* arriveAt(scene, karateFight, bulldog);
        yield* fightCheckpointGuard(scene, karateGuy, {
          guard: 'Karate checkpoint guard',
          cleared: 'Clear the karate guy',
        });
        scene.resumeAtNextCheckpoint();
      },
    },
    {
      at: 57.47,
      timePenaltySeconds: 40,
      *play(scene) {
        scene.triggerEnemyTimeouts();
        yield scene.spawn(mafioso, 'First mafioso', fromRight);
        yield scene.spawn(mafioso, 'Slow approach', slowFromLeft);
        yield scene.spawn(granny, 'Granny', fromLeft);
        do {
          yield scene.spawn(mafioso, 'Mafioso wave', rushFromRight);
        } while (yield scene.repeatThrough(finalKarateGuy));

        scene.triggerEnemyTimeouts();
        yield scene.spawn(granny, 'Returning granny', fromLeft);
        yield scene.spawn(karateGuy, 'Final karate guy');
      },
    },
  ],
});
