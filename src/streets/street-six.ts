import { bulldog } from '../actors/bulldog.js';
import { granny } from '../actors/granny.js';
import { karateGuy } from '../actors/karate-guy.js';
import { mafioso } from '../actors/mafioso.js';
import {
  fromLeft,
  fromRight,
  marginFromRight,
  repeatedFromRight,
  rushFromLeft,
  slowFromRight,
} from '../actors/entry.js';
import duskGreyStoops from '../../assets/graphics/panoramas/dusk-grey-stoops.png';
import duskGreyStoopsSecondEncounter from '../../assets/graphics/panoramas/dusk-grey-stoops-second-encounter.png';
import { Street } from './street.js';

const grannyAndSlowMafiosi = 47.41;
const repeatedMafioso = 68.97;
const marginMafiosoWave = 77.59;
const karateGuyWave = 98.28;

export const sixthStreet = new Street({
  id: 6,
  nextId: 7,
  timeLimitSeconds: 120,
  enemyReach: 64,
  fastMomentum: true,
  strikes: { family: 'combination', sweep: false },
  panorama: duskGreyStoops,
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(mafioso.cast, 'Margin mafioso', marginFromRight);
        yield scene.spawn(mafioso.cast, 'Rushing mafioso', rushFromLeft);
        yield* scene.arriveAt(grannyAndSlowMafiosi);
        yield scene.spawn(granny.cast, 'Granny', fromLeft);
        do {
          yield scene.spawn(mafioso.cast, 'Slow mafioso wave', slowFromRight);
        } while (yield scene.repeatThrough(repeatedMafioso));

        yield scene.spawn(mafioso.cast, 'Repeated mafioso', repeatedFromRight);
        // This street has no fight that pauses scrolling; the checkpoint simply follows the wave.
      },
    },
    {
      at: 34.48,
      panorama: duskGreyStoopsSecondEncounter,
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
