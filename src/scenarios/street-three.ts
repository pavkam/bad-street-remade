import { bulldog } from '../game/actors/bulldog/bulldog.js';
import { granny } from '../game/actors/granny/granny.js';
import { karateGuy } from '../game/actors/karate/karate.js';
import { mafioso } from '../game/actors/mafioso/mafioso.js';
import { scalper } from '../game/actors/scalper/scalper.js';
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
  enemyReach: 60,
  strikes: { family: 'rising', sweep: true },
  panorama: 'park-fence',
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(mafioso.cast, 'First rushing mafioso', rushFromRight);
        yield scene.spawn(mafioso.cast, 'Second rushing mafioso', rushFromLeft);
        yield* arriveAt(scene, scalperPair);
        yield scene.spawn(scalper.cast, 'Scalper');
        yield scene.spawn(mafioso.cast, 'Scalper escort', rushFromRight);
        yield* arriveAt(scene, grannyPatrol);
        yield scene.spawn(mafioso.cast, 'Patrol', patrolFromRight);
        yield scene.spawn(granny.cast, 'Granny with patrol', fromRight);
        yield* arriveAt(scene, returningGranny);
        yield scene.spawn(granny.cast, 'Returning granny', fromLeft);
        yield scene.spawn(mafioso.cast, 'Granny escort', fromRight);
        yield* arriveAt(scene, checkpointGuards);
        scene.pauseScrolling();
        yield scene.spawn(mafioso.cast, 'First checkpoint guard', rushFromRight);
        yield scene.spawn(mafioso.cast, 'Second checkpoint guard', rushFromLeft);
        yield scene.waitForEnemies(mafioso.cast, 'Clear the left facing mafioso', fromRight);
        scene.resumeAtNextCheckpoint();
      },
    },
    {
      at: 22.99,
      timePenaltySeconds: 30,
      *play(scene) {
        yield scene.spawn(mafioso.cast, 'Checkpoint rush', rushFromRight);
        yield scene.spawn(bulldog.cast, 'Bulldog');
        yield* arriveAt(scene, bulldogPatrol);
        yield scene.spawn(mafioso.cast, 'Patrol', patrolFromRight);
        yield scene.spawn(bulldog.cast, 'Patrol bulldog');
        yield* arriveAt(scene, rushingMafioso, bulldog.cast);
        yield scene.spawn(mafioso.cast, 'Rushing mafioso', slowFromRight);
        yield* arriveAt(scene, grannyPair);
        yield scene.spawn(granny.cast, 'Granny', fromRight);
        yield scene.spawn(mafioso.cast, 'Granny escort', patrolFromRight);
        yield* arriveAt(scene, scalperAndBulldog);
        yield scene.spawn(scalper.cast, 'Scalper');
        yield scene.spawn(bulldog.cast, 'Bulldog with scalper');
        yield* arriveAt(scene, karateFight, bulldog.cast);
        yield* fightCheckpointGuard(scene, karateGuy.cast, {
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
        yield scene.spawn(mafioso.cast, 'First mafioso', fromRight);
        yield scene.spawn(mafioso.cast, 'Slow approach', slowFromLeft);
        yield scene.spawn(granny.cast, 'Granny', fromLeft);
        do {
          yield scene.spawn(mafioso.cast, 'Mafioso wave', rushFromRight);
        } while (yield scene.repeatThrough(finalKarateGuy));

        scene.triggerEnemyTimeouts();
        yield scene.spawn(granny.cast, 'Returning granny', fromLeft);
        yield scene.spawn(karateGuy.cast, 'Final karate guy');
      },
    },
  ],
});
