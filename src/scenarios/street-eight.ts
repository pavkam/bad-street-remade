import { bulldog } from '../game/actors/bulldog/spawn.js';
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

const bulldogAmbush = 31.61;
const grannyAndRepeatedMafiosi = 37.36;
const karateFight = 45.98;
const repeatedMafioso = 68.97;
const karatePairFight = 80.46;
const karateTrio = 94.83;

export const eighthStreet = street({
  id: 8,
  nextId: 10,
  timeLimitSeconds: 140,
  // World units (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 64 units, the longest reach.
  enemyReach: 64,
  fastMomentum: true,
  strikes: { family: 'rising', sweep: false },
  panorama: 'park-fence',
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(karateGuy, 'Opening karate guy');
        yield scene.spawn(mafioso, 'Margin mafioso', marginFromRight);
        yield scene.waitPast(bulldogAmbush);
        scene.triggerEnemyTimeouts(mafioso, fromRight);
        yield scene.spawn(bulldog, 'Bulldog ambush');
        yield* arriveAt(scene, grannyAndRepeatedMafiosi);
        yield scene.spawn(granny, 'Granny', fromLeft);
        do {
          yield scene.spawn(mafioso, 'Repeated mafioso wave', repeatedFromRight);
        } while (yield scene.repeatThrough(karateFight));

        scene.pauseScrolling();
        yield scene.spawn(karateGuy, 'Checkpoint karate guy', patrolling);
        // Grannies keep arriving for as long as the karate guy is alive.
        do {
          yield scene.spawn(granny, 'Granny reinforcement', fromRight);
        } while (yield scene.repeatWhileEnemiesRemain(karateGuy, 'Karate guy reinforcements'));

        scene.triggerEnemyTimeouts();
        scene.resumeAtNextCheckpoint();
      },
    },
    {
      at: 22.99,
      timePenaltySeconds: 30,
      *play(scene) {
        do {
          yield scene.spawn(karateGuy, 'Karate guy wave');
        } while (yield scene.repeatThrough(repeatedMafioso));

        scene.triggerEnemyTimeouts();
        yield scene.spawn(mafioso, 'Repeated mafioso', repeatedFromRight);
        do {
          yield scene.spawn(karateGuy, 'Second karate guy wave');
        } while (yield scene.repeatThrough(karatePairFight));

        scene.triggerEnemyTimeouts();
        scene.pauseScrolling();
        yield scene.spawn(karateGuy, 'Patrolling karate guard', patrolling);
        yield scene.spawn(karateGuy, 'Second karate guard');
        yield scene.waitForEnemies(karateGuy, 'Clear the karate guys');
        scene.resumeAtNextCheckpoint();
      },
    },
    {
      at: 57.47,
      timePenaltySeconds: 40,
      *play(scene) {
        yield scene.spawn(scalper, 'Final scalper');
        do {
          yield scene.spawn(mafioso, 'Repeated mafioso wave', repeatedFromRight);
        } while (yield scene.repeatThrough(karateTrio));

        scene.triggerEnemyTimeouts();
        yield scene.spawn(karateGuy, 'First patrolling karate guy', patrolling);
        yield scene.spawn(karateGuy, 'Second patrolling karate guy', patrolling);
        yield scene.spawn(karateGuy, 'Third patrolling karate guy', patrolling);
      },
    },
  ],
});
