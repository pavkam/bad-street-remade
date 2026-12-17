import { bulldog } from '../actors/bulldog.js';
import { granny } from '../actors/granny.js';
import { karateGuy } from '../actors/karate-guy.js';
import { mafioso } from '../actors/mafioso.js';
import { scalper } from '../actors/scalper.js';
import {
  fromLeft,
  fromRight,
  marginFromRight,
  patrolling,
  repeatedFromRight,
} from '../actors/entry.js';
import duskParkFence from '../../assets/graphics/panoramas/dusk-park-fence.png';
import { Street } from './street.js';

const bulldogAmbush = 31.61;
const grannyAndRepeatedMafiosi = 37.36;
const karateFight = 45.98;
const repeatedMafioso = 68.97;
const karatePairFight = 80.46;
const karateTrio = 94.83;

export const eighthStreet = new Street({
  id: 8,
  nextId: 10,
  timeLimitSeconds: 140,
  enemyReach: 64,
  fastMomentum: true,
  strikes: { family: 'rising', sweep: false },
  panorama: duskParkFence,
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(karateGuy.cast, 'Opening karate guy');
        yield scene.spawn(mafioso.cast, 'Margin mafioso', marginFromRight);
        yield scene.waitPast(bulldogAmbush);
        scene.triggerEnemyTimeouts(mafioso.cast, fromRight);
        yield scene.spawn(bulldog.cast, 'Bulldog ambush');
        yield* scene.arriveAt(grannyAndRepeatedMafiosi);
        yield scene.spawn(granny.cast, 'Granny', fromLeft);
        do {
          yield scene.spawn(mafioso.cast, 'Repeated mafioso wave', repeatedFromRight);
        } while (yield scene.repeatThrough(karateFight));

        scene.pauseScrolling();
        yield scene.spawn(karateGuy.cast, 'Checkpoint karate guy', patrolling);
        // Grannies keep arriving for as long as the karate guy is alive.
        do {
          yield scene.spawn(granny.cast, 'Granny reinforcement', fromRight);
        } while (yield scene.repeatWhileEnemiesRemain(karateGuy.cast, 'Karate guy reinforcements'));

        scene.triggerEnemyTimeouts();
        scene.resumeScrolling();
      },
    },
    {
      at: 22.99,
      timePenaltySeconds: 30,
      *play(scene) {
        do {
          yield scene.spawn(karateGuy.cast, 'Karate guy wave');
        } while (yield scene.repeatThrough(repeatedMafioso));

        scene.triggerEnemyTimeouts();
        yield scene.spawn(mafioso.cast, 'Repeated mafioso', repeatedFromRight);
        do {
          yield scene.spawn(karateGuy.cast, 'Second karate guy wave');
        } while (yield scene.repeatThrough(karatePairFight));

        scene.triggerEnemyTimeouts();
        scene.pauseScrolling();
        yield scene.spawn(karateGuy.cast, 'Patrolling karate guard', patrolling);
        yield scene.spawn(karateGuy.cast, 'Second karate guard');
        yield scene.waitForEnemies(karateGuy.cast, 'Clear the karate guys');
        scene.resumeScrolling();
      },
    },
    {
      at: 57.47,
      timePenaltySeconds: 40,
      *play(scene) {
        yield scene.spawn(scalper.cast, 'Final scalper');
        do {
          yield scene.spawn(mafioso.cast, 'Repeated mafioso wave', repeatedFromRight);
        } while (yield scene.repeatThrough(karateTrio));

        scene.triggerEnemyTimeouts();
        yield scene.spawn(karateGuy.cast, 'First patrolling karate guy', patrolling);
        yield scene.spawn(karateGuy.cast, 'Second patrolling karate guy', patrolling);
        yield scene.spawn(karateGuy.cast, 'Third patrolling karate guy', patrolling);
      },
    },
  ],
});
