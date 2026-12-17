import { bulldog } from '../actors/bulldog.js';
import { granny } from '../actors/granny.js';
import { karateGuy } from '../actors/karate-guy.js';
import { mafioso } from '../actors/mafioso.js';
import { scalper } from '../actors/scalper.js';
import {
  fromLeft,
  fromRight,
  patrolFromRight,
  rushFromLeft,
  rushFromRight,
  slowFromLeft,
  slowFromRight,
} from '../actors/entry.js';
import streetPicture from '../../assets/graphics/panoramas/street-3.png';
import { Street } from './street.js';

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

export const thirdStreet = new Street({
  id: 3,
  nextId: 4,
  timeLimitSeconds: 150,
  enemyReach: 60,
  strikes: { family: 'rising', sweep: true },
  panorama: streetPicture,
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(mafioso.cast, 'First rushing mafioso', rushFromRight);
        yield scene.spawn(mafioso.cast, 'Second rushing mafioso', rushFromLeft);
        yield* scene.arriveAt(scalperPair);
        yield scene.spawn(scalper.cast, 'Scalper');
        yield scene.spawn(mafioso.cast, 'Scalper escort', rushFromRight);
        yield* scene.arriveAt(grannyPatrol);
        yield scene.spawn(mafioso.cast, 'Patrol', patrolFromRight);
        yield scene.spawn(granny.cast, 'Granny with patrol', fromRight);
        yield* scene.arriveAt(returningGranny);
        yield scene.spawn(granny.cast, 'Returning granny', fromLeft);
        yield scene.spawn(mafioso.cast, 'Granny escort', fromRight);
        yield* scene.arriveAt(checkpointGuards);
        scene.pauseScrolling();
        yield scene.spawn(mafioso.cast, 'First checkpoint guard', rushFromRight);
        yield scene.spawn(mafioso.cast, 'Second checkpoint guard', rushFromLeft);
        yield scene.waitForEnemies(mafioso.cast, 'Clear the left facing mafioso', fromRight);
        scene.resumeScrolling();
      },
    },
    {
      at: 22.99,
      timePenaltySeconds: 30,
      *play(scene) {
        yield scene.spawn(mafioso.cast, 'Checkpoint rush', rushFromRight);
        yield scene.spawn(bulldog.cast, 'Bulldog');
        yield* scene.arriveAt(bulldogPatrol);
        yield scene.spawn(mafioso.cast, 'Patrol', patrolFromRight);
        yield scene.spawn(bulldog.cast, 'Patrol bulldog');
        yield* scene.arriveAt(rushingMafioso, bulldog.cast);
        yield scene.spawn(mafioso.cast, 'Rushing mafioso', slowFromRight);
        yield* scene.arriveAt(grannyPair);
        yield scene.spawn(granny.cast, 'Granny', fromRight);
        yield scene.spawn(mafioso.cast, 'Granny escort', patrolFromRight);
        yield* scene.arriveAt(scalperAndBulldog);
        yield scene.spawn(scalper.cast, 'Scalper');
        yield scene.spawn(bulldog.cast, 'Bulldog with scalper');
        yield* scene.arriveAt(karateFight, bulldog.cast);
        yield* scene.fightCheckpointGuard(karateGuy.cast, {
          guard: 'Karate checkpoint guard',
          cleared: 'Clear the karate guy',
        });
        scene.resumeScrolling();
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
