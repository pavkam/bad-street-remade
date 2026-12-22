import { jumpKick, piledriver } from '../units/player.js';
import { dribbler } from '../units/enemies/dribbler.js';
import { bruiser } from '../units/enemies/bruiser.js';
import { granny } from '../units/enemies/granny.js';
import { thug } from '../units/enemies/thug.js';
import { biker } from '../units/enemies/biker.js';
import { shorty } from '../units/enemies/shorty.js';
import { fromRight, marginFromRight, panorama, repeatedFromRight, street } from './engine/index.js';
import sunsetBridge from '../../assets/graphics/panoramas/sunset-bridge.png';
import loadingBay from '../../assets/graphics/panoramas/loading-bay.png';
import gloveTruck from '../../assets/graphics/panoramas/glove-truck.png';
import crownShutters from '../../assets/graphics/panoramas/crown-shutters.png';
import boxingGym from '../../assets/graphics/panoramas/boxing-gym.png';
import toPlaza from '../../assets/graphics/panoramas/to-plaza.png';
import filmPosters from '../../assets/graphics/panoramas/film-posters.png';

export const tenthStreet = street({
  units: [thug, granny, dribbler, biker, shorty, bruiser],
  timeLimitSeconds: 150,
  enemyReach: 64,
  fastMomentum: true,
  attacks: { up: jumpKick, forward: piledriver, upForward: jumpKick },
  panorama: panorama(
    'street-10',
    sunsetBridge,
    loadingBay,
    gloveTruck,
    crownShutters,
    boxingGym,
    toPlaza,
    filmPosters,
  ),
  marks: [
    { id: 'dribbler-wave', percent: 21.46 },
    { id: 'biker-fight', percent: 40.34 },
    { id: 'biker-wave', percent: 42.49 },
    { id: 'dribbler-fight', percent: 73.82 },
    { id: 'biker-finale', percent: 93.56 },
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
        } while (yield scene.repeatThrough('biker-fight'));

        yield* scene.focus('Checkpoint biker', function* (focus) {
          const guard = yield* focus.spawn(biker, 'Checkpoint biker');

          yield focus.defeated(guard);
        });
        // Shorty arrives after scrolling resumes, and only then is the checkpoint earned.
        yield* scene.spawn(shorty, 'Checkpoint shorty');
      },
    },
    {
      at: 23.18,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.arriveAt('biker-wave');
        do {
          yield* scene.spawn(biker, 'Biker wave');
        } while (yield scene.repeatThrough('dribbler-fight'));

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
      at: 56.65,
      timePenaltySeconds: 40,
      // The last gate holds ten columns early.
      gate: 95.71,
      *play(scene) {
        yield* scene.spawn(thug, 'Final thug', repeatedFromRight);
        yield* scene.spawn(granny, 'Final granny', fromRight);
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
