import { combinationStrike, forwardStrike } from '../units/player.js';
import { bulldog } from '../units/enemies/bulldog.js';
import { granny } from '../units/enemies/granny.js';
import { karateGuy } from '../units/enemies/karate-guy.js';
import { mafioso } from '../units/enemies/mafioso.js';
import {
  fromLeft,
  fromRight,
  marginFromRight,
  repeatedFromRight,
  rushFromLeft,
  slowFromRight,
  street,
} from './engine/index.js';
import streetPicture from '../../assets/graphics/panoramas/street-6.png';

export const sixthStreet = street({
  units: [mafioso, granny, bulldog, karateGuy],
  timeLimitSeconds: 120,
  enemyReach: 64,
  fastMomentum: true,
  attacks: { up: combinationStrike, forward: forwardStrike },
  panorama: streetPicture,
  marks: [
    { id: 'granny-and-slow-mafiosi', percent: 47.41 },
    { id: 'repeated-mafioso', percent: 68.97 },
    { id: 'margin-mafioso-wave', percent: 77.59 },
    { id: 'karate-guy-wave', percent: 98.28 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(mafioso, 'Margin mafioso', marginFromRight);
        yield* scene.spawn(mafioso, 'Rushing mafioso', rushFromLeft);
        yield* scene.arriveAt('granny-and-slow-mafiosi');
        yield* scene.spawn(granny, 'Granny', fromLeft);
        do {
          yield* scene.spawn(mafioso, 'Slow mafioso wave', slowFromRight);
        } while (yield scene.repeatThrough('repeated-mafioso'));

        yield* scene.spawn(mafioso, 'Repeated mafioso', repeatedFromRight);
        // This street has no fight that pauses scrolling; the checkpoint simply follows the wave.
      },
    },
    {
      at: 34.48,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.spawn(bulldog, 'Checkpoint bulldog');
        yield* scene.spawn(granny, 'Checkpoint granny', fromRight);
        yield scene.waitPast('margin-mafioso-wave');
        do {
          yield* scene.spawn(mafioso, 'Margin mafioso wave', marginFromRight);
        } while (yield scene.repeatThrough('karate-guy-wave'));

        yield* scene.spawn(karateGuy, 'Karate guy');
        // Mafiosi keep arriving for as long as the karate guy is alive.
        do {
          yield* scene.spawn(mafioso, 'Mafioso beside the karate guy', repeatedFromRight);
        } while (yield scene.repeatWhileEnemiesRemain(karateGuy, 'Karate guy reinforcements'));

        scene.triggerEnemyTimeouts();
      },
    },
  ],
  // Streets 5 and 10 come before this one and have a third restart point. Entered there, the
  // game plays this street from its opening with that point's 40 seconds off the clock.
  unlistedRestartPoint: { timePenaltySeconds: 40 },
});
