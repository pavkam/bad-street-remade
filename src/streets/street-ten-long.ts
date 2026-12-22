import { jumpKick, piledriver, spinKick } from '../units/player.js';
import { dribbler } from '../units/enemies/dribbler.js';
import { bruiser } from '../units/enemies/bruiser.js';
import { granny } from '../units/enemies/granny.js';
import { pimp } from '../units/enemies/pimp.js';
import { streetGirl } from '../units/enemies/street-girl.js';
import { businessman } from '../units/enemies/businessman.js';
import { thug } from '../units/enemies/thug.js';
import { biker } from '../units/enemies/biker.js';
import { shorty } from '../units/enemies/shorty.js';
import { fromRight, marginFromRight, panorama, repeatedFromRight, street } from './engine/index.js';
import sunsetBridge from '../../assets/graphics/panoramas/sunset-bridge.png';
import weighIn from '../../assets/graphics/panoramas/weigh-in.png';
import loadingBay from '../../assets/graphics/panoramas/loading-bay.png';
import punchbagYard from '../../assets/graphics/panoramas/punchbag-yard.png';
import gloveTruck from '../../assets/graphics/panoramas/glove-truck.png';
import trophyShop from '../../assets/graphics/panoramas/trophy-shop.png';
import crownShutters from '../../assets/graphics/panoramas/crown-shutters.png';
import roadworkAlley from '../../assets/graphics/panoramas/roadwork-alley.png';
import boxingGym from '../../assets/graphics/panoramas/boxing-gym.png';
import cutMan from '../../assets/graphics/panoramas/cut-man.png';
import toPlaza from '../../assets/graphics/panoramas/to-plaza.png';
import filmPosters from '../../assets/graphics/panoramas/film-posters.png';

/**
 * The boxing gym's street at double length: the tenth street as the game plays it. A weigh-in
 * room, a yard of punchbags, a trophy shop, an alley chalked for roadwork and a cut man's stall
 * stand between the classic's blocks. The classic's cast, blows, reach and its two guards, with
 * twice the time and a Shorty and a Bruiser in the roadwork alley.
 */
// A manager on the phone and a promoter in a feathered hat hang about the gym.
export const longTenthStreet = street({
  units: [thug, granny, dribbler, biker, shorty, bruiser, pimp, businessman, streetGirl],
  timeLimitSeconds: 300,
  enemyReach: 64,
  fastMomentum: true,
  // Three restart points of its own: none comes in from the street before or goes on to the next.
  keepsRestartPointsToItself: true,
  attacks: { up: jumpKick, forward: piledriver, back: spinKick, upForward: jumpKick },
  panorama: panorama(
    'boxing',
    sunsetBridge,
    weighIn,
    loadingBay,
    punchbagYard,
    gloveTruck,
    trophyShop,
    crownShutters,
    roadworkAlley,
    boxingGym,
    cutMan,
    toPlaza,
    filmPosters,
  ),
  marks: [
    { id: 'dribbler-wave', percent: 11 },
    { id: 'first-guard', percent: 28 },
    { id: 'biker-wave', percent: 30 },
    { id: 'second-guard', percent: 60 },
    { id: 'roadwork-alley', percent: 72 },
    { id: 'biker-finale', percent: 93 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(thug, 'Opening thug', repeatedFromRight);
        yield* scene.spawn(granny, 'Opening granny', fromRight);
        yield* scene.arriveAt('dribbler-wave');
        yield* scene.spawn(dribbler, 'Dribbler');
        do {
          yield* scene.spawn(thug, 'Margin thug wave', marginFromRight);
        } while (yield scene.repeatThrough('first-guard'));

        yield* scene.focus('Checkpoint biker', function* (focus) {
          const guard = yield* focus.spawn(biker, 'Checkpoint biker');

          yield focus.defeated(guard);
        });
        // Shorty arrives after scrolling resumes, and only then is the checkpoint earned.
        yield* scene.spawn(shorty, 'Checkpoint shorty');
      },
    },
    {
      // Forty columns before the biker's mark, where the camera stood for that fight.
      at: 19.06,
      timePenaltySeconds: 60,
      *play(scene) {
        yield* scene.arriveAt('biker-wave');
        do {
          yield* scene.spawn(biker, 'Biker wave');
        } while (yield scene.repeatThrough('second-guard'));

        yield* scene.focus('Margin thug', function* (focus) {
          yield* focus.spawn(thug, 'Margin thug', marginFromRight);
          yield* focus.spawn(thug, 'Repeated thug', repeatedFromRight);
          yield* focus.spawn(dribbler, 'Dribbler checkpoint guard');
          yield focus.waitForEnemies(dribbler, 'Clear the dribbler');
          // Stragglers time out after scrolling resumes, and the checkpoint is earned last.
        });
        scene.triggerEnemyTimeouts();
      },
    },
    {
      // Forty columns before the dribbler's mark.
      at: 51.12,
      timePenaltySeconds: 130,
      // The last gate holds ten columns early.
      gate: 97.76,
      *play(scene) {
        yield* scene.spawn(businessman, 'Manager on the phone');
        yield* scene.spawn(granny, 'Final granny', fromRight);
        yield* scene.arriveAt('roadwork-alley');
        yield* scene.spawn(shorty, 'Shorty on his roadwork');
        yield* scene.spawn(pimp, 'The promoter');
        do {
          yield* scene.spawn(biker, 'Biker wave');
        } while (yield scene.repeatThrough('biker-finale'));

        yield* scene.spawn(dribbler, 'Final dribbler');
        yield* scene.spawn(bruiser, 'Final bruiser');
        yield* scene.spawn(thug, 'Final repeated thug', repeatedFromRight);
        yield* scene.spawn(thug, 'Final margin thug', marginFromRight);
        yield* scene.spawn(biker, 'First closing biker');
        yield* scene.spawn(biker, 'Second closing biker');
      },
    },
  ],
});
