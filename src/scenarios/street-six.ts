import { bulldog } from '../game/actors/bulldog/spawn.js';
import { granny } from '../game/actors/granny/spawn.js';
import { karateGuy } from '../game/actors/karate/spawn.js';
import { mafioso } from '../game/actors/mafioso/spawn.js';
import {
  arriveAt,
  fromLeft,
  fromRight,
  marginFromRight,
  repeatedFromRight,
  rushFromLeft,
  slowFromRight,
  street,
} from '../street.js';

const grannyAndSlowMafiosi = 47.41;
const repeatedMafioso = 68.97;
const marginMafiosoWave = 77.59;
const karateGuyWave = 98.28;

export const sixthStreet = street({
  id: 6,
  nextId: 7,
  timeLimitSeconds: 120,
  // World units (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 64 units, the longest reach.
  enemyReach: 64,
  fastMomentum: true,
  strikes: { family: 'combination', sweep: false },
  panorama: 'grey-stoops',
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(mafioso, 'Margin mafioso', marginFromRight);
        yield scene.spawn(mafioso, 'Rushing mafioso', rushFromLeft);
        yield* arriveAt(scene, grannyAndSlowMafiosi);
        yield scene.spawn(granny, 'Granny', fromLeft);
        do {
          yield scene.spawn(mafioso, 'Slow mafioso wave', slowFromRight);
        } while (yield scene.repeatThrough(repeatedMafioso));

        yield scene.spawn(mafioso, 'Repeated mafioso', repeatedFromRight);
        // This street has no fight that pauses scrolling; the checkpoint simply follows the wave.
        scene.advanceCheckpoint();
      },
    },
    {
      at: 34.48,
      timePenaltySeconds: 30,
      *play(scene) {
        yield scene.spawn(bulldog, 'Checkpoint bulldog');
        yield scene.spawn(granny, 'Checkpoint granny', fromRight);
        yield scene.waitPast(marginMafiosoWave);
        do {
          yield scene.spawn(mafioso, 'Margin mafioso wave', marginFromRight);
        } while (yield scene.repeatThrough(karateGuyWave));

        yield scene.spawn(karateGuy, 'Karate guy');
        // Mafiosi keep arriving for as long as the karate guy is alive.
        do {
          yield scene.spawn(mafioso, 'Mafioso beside the karate guy', repeatedFromRight);
        } while (yield scene.repeatWhileEnemiesRemain(karateGuy, 'Karate guy reinforcements'));

        scene.triggerEnemyTimeouts();
      },
    },
  ],
});
