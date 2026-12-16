import { bulldog } from '../game/actors/bulldog/bulldog.js';
import { granny } from '../game/actors/granny/granny.js';
import { karateGuy } from '../game/actors/karate/karate.js';
import { mafioso } from '../game/actors/mafioso/mafioso.js';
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
  enemyReach: 64,
  fastMomentum: true,
  strikes: { family: 'combination', sweep: false },
  panorama: 'grey-stoops',
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(mafioso.cast, 'Margin mafioso', marginFromRight);
        yield scene.spawn(mafioso.cast, 'Rushing mafioso', rushFromLeft);
        yield* arriveAt(scene, grannyAndSlowMafiosi);
        yield scene.spawn(granny.cast, 'Granny', fromLeft);
        do {
          yield scene.spawn(mafioso.cast, 'Slow mafioso wave', slowFromRight);
        } while (yield scene.repeatThrough(repeatedMafioso));

        yield scene.spawn(mafioso.cast, 'Repeated mafioso', repeatedFromRight);
        // This street has no fight that pauses scrolling; the checkpoint simply follows the wave.
        scene.advanceCheckpoint();
      },
    },
    {
      at: 34.48,
      timePenaltySeconds: 30,
      *play(scene) {
        yield scene.spawn(bulldog.cast, 'Checkpoint bulldog');
        yield scene.spawn(granny.cast, 'Checkpoint granny', fromRight);
        yield scene.waitPast(marginMafiosoWave);
        do {
          yield scene.spawn(mafioso.cast, 'Margin mafioso wave', marginFromRight);
        } while (yield scene.repeatThrough(karateGuyWave));

        yield scene.spawn(karateGuy.cast, 'Karate guy');
        // Mafiosi keep arriving for as long as the karate guy is alive.
        do {
          yield scene.spawn(mafioso.cast, 'Mafioso beside the karate guy', repeatedFromRight);
        } while (yield scene.repeatWhileEnemiesRemain(karateGuy.cast, 'Karate guy reinforcements'));

        scene.triggerEnemyTimeouts();
      },
    },
  ],
  // Streets 5 and 10 come before this one and have a third restart point. Entered there, the
  // original plays this street from its opening with that point's 40 seconds off the clock
  // (tools/reference/observations/unlisted-restart-point.mjs).
  unlistedRestartPoint: { timePenaltySeconds: 40 },
});
