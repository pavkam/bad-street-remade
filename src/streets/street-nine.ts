import { overheadThrow, twoHandedPunch } from '../units/player.js';
import { bulldog } from '../units/enemies/bulldog.js';
import { bruiser } from '../units/enemies/bruiser.js';
import { gorilla, throwingBananas } from '../units/enemies/gorilla.js';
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
import funhouse from '../../assets/graphics/panoramas/funhouse.png';
import ticketBooth from '../../assets/graphics/panoramas/ticket-booth.png';
import ferrisWheel from '../../assets/graphics/panoramas/ferris-wheel.png';
import carousel from '../../assets/graphics/panoramas/carousel.png';
import prizeBooth from '../../assets/graphics/panoramas/prize-booth.png';
import mirrors from '../../assets/graphics/panoramas/mirrors.png';
import toRamen from '../../assets/graphics/panoramas/to-ramen.png';

export const ninthStreet = street({
  units: [gorilla, blackBelt, granny, thug, shorty, bruiser, bulldog],
  timeLimitSeconds: 150,
  enemyReach: 64,
  fastMomentum: true,
  attacks: { up: overheadThrow, forward: twoHandedPunch },
  panorama: panorama(
    'street-9',
    funhouse,
    ticketBooth,
    ferrisWheel,
    carousel,
    prizeBooth,
    mirrors,
    toRamen,
  ),
  marks: [
    { id: 'black-belt-and-granny', percent: 23.31 },
    { id: 'patrolling-black-belt', percent: 27.54 },
    { id: 'black-belt-and-thug', percent: 33.9 },
    { id: 'gorilla-fight', percent: 42.8 },
    { id: 'shorty-and-thug', percent: 74.15 },
    { id: 'bruiser-fight', percent: 82.2 },
    { id: 'closing-black-belt', percent: 99.15 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(gorilla, 'Opening gorilla', throwingBananas);
        yield* scene.spawn(gorilla, 'Patrolling gorilla', patrolling);
        yield* scene.arriveAt('black-belt-and-granny');
        yield* scene.spawn(blackBelt, 'Black Belt');
        yield* scene.spawn(granny, 'Granny', fromRight);
        yield scene.waitPast('patrolling-black-belt');
        scene.triggerEnemyTimeouts(granny, fromRight);
        yield* scene.spawn(blackBelt, 'Patrolling black belt', patrolling);
        yield* scene.arriveAt('black-belt-and-thug');
        yield* scene.spawn(blackBelt, 'Second patrolling black belt', patrolling);
        yield* scene.spawn(thug, 'Repeated thug', repeatedFromRight);
        yield scene.waitPast('gorilla-fight');
        // Unlike most fights, nothing is timed out when scrolling pauses.
        yield* scene.focus('Checkpoint gorilla', function* (focus) {
          yield* focus.spawn(gorilla, 'Checkpoint gorilla', patrolling);
          // Patrolling black belts keep arriving for as long as the gorilla is alive.
          do {
            yield* focus.spawn(blackBelt, 'Reinforcing black belt', patrolling);
          } while (yield focus.repeatWhileEnemiesRemain(gorilla, 'Gorilla reinforcements'));

          // Scrolling resumes before the leftovers time out, and the checkpoint is earned last.
        });
        scene.triggerEnemyTimeouts();
      },
    },
    {
      at: 25.85,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.spawn(blackBelt, 'Checkpoint black belt', patrolling);
        do {
          yield* scene.spawn(gorilla, 'Gorilla wave', patrolling);
        } while (yield scene.repeatThrough('shorty-and-thug'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(shorty, 'Shorty');
        yield* scene.spawn(thug, 'Repeated thug', repeatedFromRight);
        yield* scene.arriveAt('bruiser-fight');
        yield* scene.focus('First checkpoint bruiser', function* (focus) {
          yield* focus.spawn(bruiser, 'First checkpoint bruiser');
          yield* focus.spawn(bruiser, 'Second checkpoint bruiser');
          yield* focus.spawn(gorilla, 'Checkpoint gorilla', patrolling);
          // If the gorilla outlasts both bruisers, keep waiting for it too.
          do {
            yield focus.waitForEnemies(bruiser, 'Clear the bruisers');
          } while (yield focus.repeatWhileEnemiesRemain(gorilla, 'Gorilla reinforcements'));
        });
      },
    },
    {
      at: 65.25,
      timePenaltySeconds: 40,
      *play(scene) {
        yield* scene.spawn(thug, 'Final margin thug', marginFromRight);
        yield* scene.spawn(granny, 'Final granny', fromLeft);
        yield* scene.spawn(bulldog, 'Final bulldog');
        yield* scene.spawn(shorty, 'Final shorty');
        do {
          yield* scene.spawn(blackBelt, 'Patrolling Black Belt wave', patrolling);
        } while (yield scene.repeatThrough('closing-black-belt'));

        yield* scene.spawn(blackBelt, 'Closing black belt', patrolling);
        yield* scene.spawn(bruiser, 'Closing bruiser');
        yield* scene.spawn(thug, 'Closing margin thug', marginFromRight);
      },
    },
  ],
});
