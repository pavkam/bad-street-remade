import { spinKick, turningKnee, uppercut } from '../units/player.js';
import { bulldog } from '../units/enemies/bulldog.js';
import { bruiser } from '../units/enemies/bruiser.js';
import { gorilla, throwingBananas } from '../units/enemies/gorilla.js';
import { granny } from '../units/enemies/granny.js';
import { blackBelt } from '../units/enemies/black-belt.js';
import { oldMan } from '../units/enemies/old-man.js';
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
import strongmanBell from '../../assets/graphics/panoramas/strongman-bell.png';
import ticketBooth from '../../assets/graphics/panoramas/ticket-booth.png';
import candyFloss from '../../assets/graphics/panoramas/candy-floss.png';
import ferrisWheel from '../../assets/graphics/panoramas/ferris-wheel.png';
import ghostTrain from '../../assets/graphics/panoramas/ghost-train.png';
import carousel from '../../assets/graphics/panoramas/carousel.png';
import duckShoot from '../../assets/graphics/panoramas/duck-shoot.png';
import prizeBooth from '../../assets/graphics/panoramas/prize-booth.png';
import dodgems from '../../assets/graphics/panoramas/dodgems.png';
import mirrors from '../../assets/graphics/panoramas/mirrors.png';
import fishBowlStall from '../../assets/graphics/panoramas/fish-bowl-stall.png';
import toRamen from '../../assets/graphics/panoramas/to-ramen.png';

/**
 * The fair at double length: the ninth street as the game plays it. A strongman's bell, a candy
 * floss stall, a ghost train, a duck shoot, the dodgems and a stall of fish bowls stand between the
 * classic's rides. The classic's cast, blows, reach and its two guards, with twice the time and a
 * gorilla throwing bananas on the midway.
 */
export const longNinthStreet = street({
  units: [gorilla, blackBelt, granny, thug, shorty, bruiser, bulldog, oldMan],
  timeLimitSeconds: 300,
  enemyReach: 64,
  fastMomentum: true,
  // Three restart points of its own: none comes in from the street before or goes on to the next.
  keepsRestartPointsToItself: true,
  attacks: { up: uppercut, forward: turningKnee, back: spinKick },
  panorama: panorama(
    'fair',
    funhouse,
    strongmanBell,
    ticketBooth,
    candyFloss,
    ferrisWheel,
    ghostTrain,
    carousel,
    duckShoot,
    prizeBooth,
    dodgems,
    mirrors,
    fishBowlStall,
    toRamen,
  ),
  marks: [
    { id: 'black-belt-and-granny', percent: 11 },
    { id: 'patrolling-black-belt', percent: 14 },
    { id: 'black-belt-and-thug', percent: 19 },
    { id: 'first-guard', percent: 28 },
    { id: 'shorty-and-thug', percent: 48 },
    { id: 'second-guard', percent: 60 },
    { id: 'midway-gorilla', percent: 72 },
    { id: 'black-belt-wave', percent: 81 },
    { id: 'closing-black-belt', percent: 97 },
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
        yield scene.waitPast('first-guard');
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
      // Forty columns before the gorilla's mark, where the camera stood for that fight.
      at: 19.26,
      timePenaltySeconds: 60,
      *play(scene) {
        yield* scene.spawn(blackBelt, 'Checkpoint black belt', patrolling);
        do {
          yield* scene.spawn(gorilla, 'Gorilla wave', patrolling);
        } while (yield scene.repeatThrough('shorty-and-thug'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(shorty, 'Shorty');
        yield* scene.spawn(thug, 'Repeated thug', repeatedFromRight);
        yield* scene.arriveAt('second-guard');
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
      // Forty columns before the Bruisers' mark.
      at: 51.3,
      timePenaltySeconds: 130,
      *play(scene) {
        yield* scene.spawn(thug, 'Final margin thug', marginFromRight);
        yield* scene.spawn(granny, 'Final granny', fromLeft);
        yield* scene.spawn(bulldog, 'Final bulldog');
        yield* scene.spawn(shorty, 'Final shorty');
        yield* scene.arriveAt('midway-gorilla');
        yield* scene.spawn(gorilla, 'Gorilla on the midway', throwingBananas);
        yield* scene.spawn(oldMan, 'Old man at the fair', fromRight);
        yield* scene.arriveAt('black-belt-wave');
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
