import { bulldog } from '../game/actors/bulldog/spawn.js';
import { fatty } from '../game/actors/fatty/spawn.js';
import { gorilla } from '../game/actors/gorilla/spawn.js';
import { granny } from '../game/actors/granny/spawn.js';
import { karateGuy } from '../game/actors/karate/spawn.js';
import { mafioso } from '../game/actors/mafioso/spawn.js';
import { scalper } from '../game/actors/scalper/spawn.js';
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
  // World units (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 64 units, the longest reach.
  enemyReach: 64,
  fastMomentum: true,
  strikes: { family: 'heldLinked', sweep: false },
  panorama: 'brick-shopfronts',
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(gorilla, 'Opening gorilla');
        yield scene.spawn(gorilla, 'Patrolling gorilla', patrolling);
        yield* arriveAt(scene, karateAndGranny);
        yield scene.spawn(karateGuy, 'Karate guy');
        yield scene.spawn(granny, 'Granny', fromRight);
        yield scene.waitPast(patrollingKarateGuy);
        scene.triggerEnemyTimeouts(granny, fromRight);
        yield scene.spawn(karateGuy, 'Patrolling karate guy', patrolling);
        yield* arriveAt(scene, karateAndMafioso);
        yield scene.spawn(karateGuy, 'Second patrolling karate guy', patrolling);
        yield scene.spawn(mafioso, 'Repeated mafioso', repeatedFromRight);
        yield scene.waitPast(gorillaFight);
        // Unlike most fights, nothing is timed out when scrolling pauses.
        scene.pauseScrolling();
        yield scene.spawn(gorilla, 'Checkpoint gorilla', patrolling);
        // Patrolling karate guys keep arriving for as long as the gorilla is alive.
        do {
          yield scene.spawn(karateGuy, 'Reinforcing karate guy', patrolling);
        } while (yield scene.repeatWhileEnemiesRemain(gorilla, 'Gorilla reinforcements'));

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
        yield scene.spawn(karateGuy, 'Checkpoint karate guy', patrolling);
        do {
          yield scene.spawn(gorilla, 'Gorilla wave', patrolling);
        } while (yield scene.repeatThrough(scalperAndMafioso));

        scene.triggerEnemyTimeouts();
        yield scene.spawn(scalper, 'Scalper');
        yield scene.spawn(mafioso, 'Repeated mafioso', repeatedFromRight);
        yield* arriveAt(scene, fattyFight);
        scene.pauseScrolling();
        yield scene.spawn(fatty, 'First checkpoint fatty');
        yield scene.spawn(fatty, 'Second checkpoint fatty');
        yield scene.spawn(gorilla, 'Checkpoint gorilla', patrolling);
        // The fatties' wait is reissued for as long as the gorilla survives them.
        do {
          yield scene.waitForEnemies(fatty, 'Clear the fatties');
        } while (yield scene.repeatWhileEnemiesRemain(gorilla, 'Gorilla reinforcements'));

        scene.resumeAtNextCheckpoint();
      },
    },
    {
      at: 65.25,
      timePenaltySeconds: 40,
      *play(scene) {
        yield scene.spawn(mafioso, 'Final margin mafioso', marginFromRight);
        yield scene.spawn(granny, 'Final granny', fromLeft);
        yield scene.spawn(bulldog, 'Final bulldog');
        yield scene.spawn(scalper, 'Final scalper');
        do {
          yield scene.spawn(karateGuy, 'Patrolling karate wave', patrolling);
        } while (yield scene.repeatThrough(closingKarateGuy));

        yield scene.spawn(karateGuy, 'Closing karate guy', patrolling);
        yield scene.spawn(fatty, 'Closing fatty');
        yield scene.spawn(mafioso, 'Closing margin mafioso', marginFromRight);
      },
    },
  ],
});
