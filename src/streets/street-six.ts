import { CombinationStrike, ForwardStrike } from '../units/player/actions/index.js';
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
} from './entry.js';
import streetPicture from '../../assets/graphics/panoramas/street-6.png';
import { Street } from './street.js';

export const sixthStreet = new Street({
  id: 6,
  nextId: 7,
  timeLimitSeconds: 120,
  enemyReach: 64,
  fastMomentum: true,
  attacks: { up: CombinationStrike, forward: ForwardStrike },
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
        yield* scene.spawn(mafioso.cast, 'Margin mafioso', marginFromRight);
        yield* scene.spawn(mafioso.cast, 'Rushing mafioso', rushFromLeft);
        yield* scene.arriveAt('granny-and-slow-mafiosi');
        yield* scene.spawn(granny.cast, 'Granny', fromLeft);
        do {
          yield* scene.spawn(mafioso.cast, 'Slow mafioso wave', slowFromRight);
        } while (yield scene.repeatThrough('repeated-mafioso'));

        yield* scene.spawn(mafioso.cast, 'Repeated mafioso', repeatedFromRight);
        // This street has no fight that pauses scrolling; the checkpoint simply follows the wave.
      },
    },
    {
      at: 34.48,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.spawn(bulldog.cast, 'Checkpoint bulldog');
        yield* scene.spawn(granny.cast, 'Checkpoint granny', fromRight);
        yield scene.waitPast('margin-mafioso-wave');
        do {
          yield* scene.spawn(mafioso.cast, 'Margin mafioso wave', marginFromRight);
        } while (yield scene.repeatThrough('karate-guy-wave'));

        yield* scene.spawn(karateGuy.cast, 'Karate guy');
        // Mafiosi keep arriving for as long as the karate guy is alive.
        do {
          yield* scene.spawn(mafioso.cast, 'Mafioso beside the karate guy', repeatedFromRight);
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
