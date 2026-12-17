import { ExtendedStrike, HeldLinkedStrike } from '../units/player/actions/index.js';
import { bulldog } from '../units/enemies/bulldog.js';
import { fatty } from '../units/enemies/fatty.js';
import { gorilla } from '../units/enemies/gorilla.js';
import { granny } from '../units/enemies/granny.js';
import { karateGuy } from '../units/enemies/karate-guy.js';
import { mafioso } from '../units/enemies/mafioso.js';
import { scalper } from '../units/enemies/scalper.js';
import { fromLeft, fromRight, marginFromRight, patrolling, repeatedFromRight } from './entry.js';
import streetPicture from '../../assets/graphics/panoramas/street-9.png';
import { Street } from './street.js';

export const ninthStreet = new Street({
  id: 9,
  nextId: 8,
  timeLimitSeconds: 150,
  enemyReach: 64,
  fastMomentum: true,
  attacks: { up: HeldLinkedStrike, forward: ExtendedStrike },
  panorama: streetPicture,
  marks: [
    { id: 'karate-and-granny', percent: 23.31 },
    { id: 'patrolling-karate-guy', percent: 27.54 },
    { id: 'karate-and-mafioso', percent: 33.9 },
    { id: 'gorilla-fight', percent: 42.8 },
    { id: 'scalper-and-mafioso', percent: 74.15 },
    { id: 'fatty-fight', percent: 82.2 },
    { id: 'closing-karate-guy', percent: 99.15 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(gorilla.cast, 'Opening gorilla');
        yield* scene.spawn(gorilla.cast, 'Patrolling gorilla', patrolling);
        yield* scene.arriveAt('karate-and-granny');
        yield* scene.spawn(karateGuy.cast, 'Karate guy');
        yield* scene.spawn(granny.cast, 'Granny', fromRight);
        yield scene.waitPast('patrolling-karate-guy');
        scene.triggerEnemyTimeouts(granny.cast, fromRight);
        yield* scene.spawn(karateGuy.cast, 'Patrolling karate guy', patrolling);
        yield* scene.arriveAt('karate-and-mafioso');
        yield* scene.spawn(karateGuy.cast, 'Second patrolling karate guy', patrolling);
        yield* scene.spawn(mafioso.cast, 'Repeated mafioso', repeatedFromRight);
        yield scene.waitPast('gorilla-fight');
        // Unlike most fights, nothing is timed out when scrolling pauses.
        yield* scene.focus('Checkpoint gorilla', function* (focus) {
          yield* focus.spawn(gorilla.cast, 'Checkpoint gorilla', patrolling);
          // Patrolling karate guys keep arriving for as long as the gorilla is alive.
          do {
            yield* focus.spawn(karateGuy.cast, 'Reinforcing karate guy', patrolling);
          } while (yield focus.repeatWhileEnemiesRemain(gorilla.cast, 'Gorilla reinforcements'));

          // Scrolling resumes before the leftovers time out, and the checkpoint is earned last.
        });
        scene.triggerEnemyTimeouts();
      },
    },
    {
      at: 25.85,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.spawn(karateGuy.cast, 'Checkpoint karate guy', patrolling);
        do {
          yield* scene.spawn(gorilla.cast, 'Gorilla wave', patrolling);
        } while (yield scene.repeatThrough('scalper-and-mafioso'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(scalper.cast, 'Scalper');
        yield* scene.spawn(mafioso.cast, 'Repeated mafioso', repeatedFromRight);
        yield* scene.arriveAt('fatty-fight');
        yield* scene.focus('First checkpoint fatty', function* (focus) {
          yield* focus.spawn(fatty.cast, 'First checkpoint fatty');
          yield* focus.spawn(fatty.cast, 'Second checkpoint fatty');
          yield* focus.spawn(gorilla.cast, 'Checkpoint gorilla', patrolling);
          // The fatties' wait is reissued for as long as the gorilla survives them.
          do {
            yield focus.waitForEnemies(fatty.cast, 'Clear the fatties');
          } while (yield focus.repeatWhileEnemiesRemain(gorilla.cast, 'Gorilla reinforcements'));
        });
      },
    },
    {
      at: 65.25,
      timePenaltySeconds: 40,
      *play(scene) {
        yield* scene.spawn(mafioso.cast, 'Final margin mafioso', marginFromRight);
        yield* scene.spawn(granny.cast, 'Final granny', fromLeft);
        yield* scene.spawn(bulldog.cast, 'Final bulldog');
        yield* scene.spawn(scalper.cast, 'Final scalper');
        do {
          yield* scene.spawn(karateGuy.cast, 'Patrolling karate wave', patrolling);
        } while (yield scene.repeatThrough('closing-karate-guy'));

        yield* scene.spawn(karateGuy.cast, 'Closing karate guy', patrolling);
        yield* scene.spawn(fatty.cast, 'Closing fatty');
        yield* scene.spawn(mafioso.cast, 'Closing margin mafioso', marginFromRight);
      },
    },
  ],
});
