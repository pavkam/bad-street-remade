import { bulldog } from '../game/actors/bulldog/bulldog.js';
import { fatty } from '../game/actors/fatty/fatty.js';
import { gorilla } from '../game/actors/gorilla/gorilla.js';
import { granny } from '../game/actors/granny/granny.js';
import { karateGuy } from '../game/actors/karate/karate.js';
import { mafioso } from '../game/actors/mafioso/mafioso.js';
import { scalper } from '../game/actors/scalper/scalper.js';
import {
  arriveAt,
  fromLeft,
  fromRight,
  marginFromRight,
  patrolling,
  repeatedFromRight,
  street,
} from '../street.js';

const karateAndGranny = 23.31;
const patrollingKarateGuy = 27.54;
const karateAndMafioso = 33.9;
const gorillaFight = 42.8;
const scalperAndMafioso = 74.15;
const fattyFight = 82.2;
const closingKarateGuy = 99.15;

export const ninthStreet = street({
  id: 9,
  nextId: 8,
  timeLimitSeconds: 150,
  enemyReach: 64,
  fastMomentum: true,
  strikes: { family: 'heldLinked', sweep: false },
  panorama: 'brick-shopfronts',
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(gorilla.cast, 'Opening gorilla');
        yield scene.spawn(gorilla.cast, 'Patrolling gorilla', patrolling);
        yield* arriveAt(scene, karateAndGranny);
        yield scene.spawn(karateGuy.cast, 'Karate guy');
        yield scene.spawn(granny.cast, 'Granny', fromRight);
        yield scene.waitPast(patrollingKarateGuy);
        scene.triggerEnemyTimeouts(granny.cast, fromRight);
        yield scene.spawn(karateGuy.cast, 'Patrolling karate guy', patrolling);
        yield* arriveAt(scene, karateAndMafioso);
        yield scene.spawn(karateGuy.cast, 'Second patrolling karate guy', patrolling);
        yield scene.spawn(mafioso.cast, 'Repeated mafioso', repeatedFromRight);
        yield scene.waitPast(gorillaFight);
        // Unlike most fights, nothing is timed out when scrolling pauses.
        scene.pauseScrolling();
        yield scene.spawn(gorilla.cast, 'Checkpoint gorilla', patrolling);
        // Patrolling karate guys keep arriving for as long as the gorilla is alive.
        do {
          yield scene.spawn(karateGuy.cast, 'Reinforcing karate guy', patrolling);
        } while (yield scene.repeatWhileEnemiesRemain(gorilla.cast, 'Gorilla reinforcements'));

        // Scrolling resumes before the leftovers time out, and the checkpoint is earned last.
        scene.resumeScrolling();
        scene.triggerEnemyTimeouts();
        scene.advanceCheckpoint();
      },
    },
    {
      at: 25.85,
      timePenaltySeconds: 30,
      *play(scene) {
        yield scene.spawn(karateGuy.cast, 'Checkpoint karate guy', patrolling);
        do {
          yield scene.spawn(gorilla.cast, 'Gorilla wave', patrolling);
        } while (yield scene.repeatThrough(scalperAndMafioso));

        scene.triggerEnemyTimeouts();
        yield scene.spawn(scalper.cast, 'Scalper');
        yield scene.spawn(mafioso.cast, 'Repeated mafioso', repeatedFromRight);
        yield* arriveAt(scene, fattyFight);
        scene.pauseScrolling();
        yield scene.spawn(fatty.cast, 'First checkpoint fatty');
        yield scene.spawn(fatty.cast, 'Second checkpoint fatty');
        yield scene.spawn(gorilla.cast, 'Checkpoint gorilla', patrolling);
        // The fatties' wait is reissued for as long as the gorilla survives them.
        do {
          yield scene.waitForEnemies(fatty.cast, 'Clear the fatties');
        } while (yield scene.repeatWhileEnemiesRemain(gorilla.cast, 'Gorilla reinforcements'));

        scene.resumeAtNextCheckpoint();
      },
    },
    {
      at: 65.25,
      timePenaltySeconds: 40,
      *play(scene) {
        yield scene.spawn(mafioso.cast, 'Final margin mafioso', marginFromRight);
        yield scene.spawn(granny.cast, 'Final granny', fromLeft);
        yield scene.spawn(bulldog.cast, 'Final bulldog');
        yield scene.spawn(scalper.cast, 'Final scalper');
        do {
          yield scene.spawn(karateGuy.cast, 'Patrolling karate wave', patrolling);
        } while (yield scene.repeatThrough(closingKarateGuy));

        yield scene.spawn(karateGuy.cast, 'Closing karate guy', patrolling);
        yield scene.spawn(fatty.cast, 'Closing fatty');
        yield scene.spawn(mafioso.cast, 'Closing margin mafioso', marginFromRight);
      },
    },
  ],
});
