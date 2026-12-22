import { risingLowBlow, turningKnee } from '../units/player.js';
import { bulldog } from '../units/enemies/bulldog.js';
import { granny } from '../units/enemies/granny.js';
import { blackBelt } from '../units/enemies/black-belt.js';
import { thug } from '../units/enemies/thug.js';
import { shorty } from '../units/enemies/shorty.js';
import {
  fromLeft,
  fromRight,
  marginFromRight,
  panorama,
  patrolling,
  repeatedFromRight,
  street,
} from './engine/index.js';
import noodleBar from '../../assets/graphics/panoramas/noodle-bar.png';
import lanterns from '../../assets/graphics/panoramas/lanterns.png';
import maskShop from '../../assets/graphics/panoramas/mask-shop.png';
import dojo from '../../assets/graphics/panoramas/dojo.png';
import toBingo from '../../assets/graphics/panoramas/to-bingo.png';

export const eighthStreet = street({
  units: [blackBelt, thug, bulldog, granny, shorty],
  timeLimitSeconds: 140,
  enemyReach: 64,
  fastMomentum: true,
  attacks: { up: risingLowBlow, forward: turningKnee },
  panorama: panorama('street-8', noodleBar, lanterns, maskShop, dojo, toBingo),
  marks: [
    { id: 'bulldog-ambush', percent: 31.61 },
    { id: 'granny-and-repeated-thugs', percent: 37.36 },
    { id: 'black-belt-fight', percent: 45.98 },
    { id: 'repeated-thug', percent: 68.97 },
    { id: 'black-belt-pair-fight', percent: 80.46 },
    { id: 'black-belt-trio', percent: 94.83 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(blackBelt, 'Opening black belt');
        yield* scene.spawn(thug, 'Margin thug', marginFromRight);
        yield scene.waitPast('bulldog-ambush');
        scene.triggerEnemyTimeouts(thug, fromRight);
        yield* scene.spawn(bulldog, 'Bulldog ambush');
        yield* scene.arriveAt('granny-and-repeated-thugs');
        yield* scene.spawn(granny, 'Granny', fromLeft);
        do {
          yield* scene.spawn(thug, 'Repeated thug wave', repeatedFromRight);
        } while (yield scene.repeatThrough('black-belt-fight'));

        yield* scene.focus('Checkpoint black belt', function* (focus) {
          yield* focus.spawn(blackBelt, 'Checkpoint black belt', patrolling);
          // Grannies keep arriving for as long as the black belt is alive.
          do {
            yield* focus.spawn(granny, 'Granny reinforcement', fromRight);
          } while (yield focus.repeatWhileEnemiesRemain(blackBelt, 'Black Belt reinforcements'));

          focus.triggerEnemyTimeouts();
        });
      },
    },
    {
      at: 22.99,
      timePenaltySeconds: 30,
      *play(scene) {
        do {
          yield* scene.spawn(blackBelt, 'Black Belt wave');
        } while (yield scene.repeatThrough('repeated-thug'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(thug, 'Repeated thug', repeatedFromRight);
        do {
          yield* scene.spawn(blackBelt, 'Second black belt wave');
        } while (yield scene.repeatThrough('black-belt-pair-fight'));

        scene.triggerEnemyTimeouts();
        yield* scene.focus('Patrolling Black Belt guard', function* (focus) {
          yield* focus.spawn(blackBelt, 'Patrolling Black Belt guard', patrolling);
          yield* focus.spawn(blackBelt, 'Second Black Belt guard');
          yield focus.waitForEnemies(blackBelt, 'Clear the black belts');
        });
      },
    },
    {
      at: 57.47,
      timePenaltySeconds: 40,
      *play(scene) {
        yield* scene.spawn(shorty, 'Final shorty');
        do {
          yield* scene.spawn(thug, 'Repeated thug wave', repeatedFromRight);
        } while (yield scene.repeatThrough('black-belt-trio'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(blackBelt, 'First patrolling black belt', patrolling);
        yield* scene.spawn(blackBelt, 'Second patrolling black belt', patrolling);
        yield* scene.spawn(blackBelt, 'Third patrolling black belt', patrolling);
      },
    },
  ],
});
