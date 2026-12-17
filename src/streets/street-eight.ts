import { RisingStrike, TurningStrike } from '../units/player/actions/index.js';
import { bulldog } from '../units/enemies/bulldog.js';
import { granny } from '../units/enemies/granny.js';
import { karateGuy } from '../units/enemies/karate-guy.js';
import { mafioso } from '../units/enemies/mafioso.js';
import { scalper } from '../units/enemies/scalper.js';
import { fromLeft, fromRight, marginFromRight, patrolling, repeatedFromRight } from './entry.js';
import streetPicture from '../../assets/graphics/panoramas/street-8.png';
import { Street } from './street.js';

export const eighthStreet = new Street({
  id: 8,
  nextId: 10,
  timeLimitSeconds: 140,
  enemyReach: 64,
  fastMomentum: true,
  attacks: { up: RisingStrike, forward: TurningStrike },
  panorama: streetPicture,
  marks: [
    { id: 'bulldog-ambush', percent: 31.61 },
    { id: 'granny-and-repeated-mafiosi', percent: 37.36 },
    { id: 'karate-fight', percent: 45.98 },
    { id: 'repeated-mafioso', percent: 68.97 },
    { id: 'karate-pair-fight', percent: 80.46 },
    { id: 'karate-trio', percent: 94.83 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(karateGuy.cast, 'Opening karate guy');
        yield* scene.spawn(mafioso.cast, 'Margin mafioso', marginFromRight);
        yield scene.waitPast('bulldog-ambush');
        scene.triggerEnemyTimeouts(mafioso.cast, fromRight);
        yield* scene.spawn(bulldog.cast, 'Bulldog ambush');
        yield* scene.arriveAt('granny-and-repeated-mafiosi');
        yield* scene.spawn(granny.cast, 'Granny', fromLeft);
        do {
          yield* scene.spawn(mafioso.cast, 'Repeated mafioso wave', repeatedFromRight);
        } while (yield scene.repeatThrough('karate-fight'));

        yield* scene.focus('Checkpoint karate guy', function* (focus) {
          yield* focus.spawn(karateGuy.cast, 'Checkpoint karate guy', patrolling);
          // Grannies keep arriving for as long as the karate guy is alive.
          do {
            yield* focus.spawn(granny.cast, 'Granny reinforcement', fromRight);
          } while (
            yield focus.repeatWhileEnemiesRemain(karateGuy.cast, 'Karate guy reinforcements')
          );

          focus.triggerEnemyTimeouts();
        });
      },
    },
    {
      at: 22.99,
      timePenaltySeconds: 30,
      *play(scene) {
        do {
          yield* scene.spawn(karateGuy.cast, 'Karate guy wave');
        } while (yield scene.repeatThrough('repeated-mafioso'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(mafioso.cast, 'Repeated mafioso', repeatedFromRight);
        do {
          yield* scene.spawn(karateGuy.cast, 'Second karate guy wave');
        } while (yield scene.repeatThrough('karate-pair-fight'));

        scene.triggerEnemyTimeouts();
        yield* scene.focus('Patrolling karate guard', function* (focus) {
          yield* focus.spawn(karateGuy.cast, 'Patrolling karate guard', patrolling);
          yield* focus.spawn(karateGuy.cast, 'Second karate guard');
          yield focus.waitForEnemies(karateGuy.cast, 'Clear the karate guys');
        });
      },
    },
    {
      at: 57.47,
      timePenaltySeconds: 40,
      *play(scene) {
        yield* scene.spawn(scalper.cast, 'Final scalper');
        do {
          yield* scene.spawn(mafioso.cast, 'Repeated mafioso wave', repeatedFromRight);
        } while (yield scene.repeatThrough('karate-trio'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(karateGuy.cast, 'First patrolling karate guy', patrolling);
        yield* scene.spawn(karateGuy.cast, 'Second patrolling karate guy', patrolling);
        yield* scene.spawn(karateGuy.cast, 'Third patrolling karate guy', patrolling);
      },
    },
  ],
});
