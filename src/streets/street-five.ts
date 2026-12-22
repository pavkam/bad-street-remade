import { jumpKick, piledriver, spinKick } from '../units/player.js';
import { dribbler } from '../units/enemies/dribbler.js';
import { bulldog } from '../units/enemies/bulldog.js';
import { bruiser } from '../units/enemies/bruiser.js';
import { granny } from '../units/enemies/granny.js';
import { thug } from '../units/enemies/thug.js';
import { biker } from '../units/enemies/biker.js';
import { shorty } from '../units/enemies/shorty.js';
import {
  fromLeft,
  fromRight,
  panorama,
  repeatedFromRight,
  slowFromRight,
  street,
} from './engine/index.js';
import sneakerWall from '../../assets/graphics/panoramas/sneaker-wall.png';
import elStairs from '../../assets/graphics/panoramas/el-stairs.png';
import basketballCourt from '../../assets/graphics/panoramas/basketball-court.png';
import motoGarage from '../../assets/graphics/panoramas/moto-garage.png';
import toBank from '../../assets/graphics/panoramas/to-bank.png';
import filmPosters from '../../assets/graphics/panoramas/film-posters.png';

export const fifthStreet = street({
  units: [bruiser, thug, shorty, granny, bulldog, dribbler, biker],
  timeLimitSeconds: 150,
  enemyReach: 64,
  attacks: { up: jumpKick, forward: piledriver, back: spinKick, upForward: jumpKick },
  panorama: panorama(
    'street-5',
    sneakerWall,
    elStairs,
    basketballCourt,
    motoGarage,
    toBank,
    filmPosters,
  ),
  marks: [
    { id: 'slow-thug-wave', percent: 23.61 },
    { id: 'thug-checkpoint-fight', percent: 40.34 },
    { id: 'bulldog-and-repeated-thugs', percent: 64.38 },
    { id: 'dribbler-fight', percent: 73.82 },
    { id: 'biker-finale', percent: 94.42 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(bruiser, 'Opening bruiser');
        yield* scene.spawn(thug, 'Opening thug', slowFromRight);
        yield scene.waitPast('slow-thug-wave');
        scene.triggerEnemyTimeouts(thug, fromRight);
        do {
          yield* scene.spawn(thug, 'Slow thug wave', slowFromRight);
        } while (yield scene.repeatThrough('thug-checkpoint-fight'));

        yield* scene.focus('First checkpoint thug', function* (focus) {
          yield* focus.spawn(thug, 'First checkpoint thug', repeatedFromRight);
          yield* focus.spawn(thug, 'Second checkpoint thug', repeatedFromRight);
          yield focus.waitForEnemies(thug, 'Clear the thugs', fromRight);
          // Shorty arrives after scrolling resumes, and only then is the checkpoint earned.
        });
        yield* scene.spawn(shorty, 'Checkpoint shorty');
      },
    },
    {
      at: 23.18,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.spawn(granny, 'Checkpoint granny', fromLeft);
        do {
          yield* scene.spawn(thug, 'Slow thug wave', slowFromRight);
        } while (yield scene.repeatThrough('bulldog-and-repeated-thugs'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(bulldog, 'Bulldog');
        do {
          yield* scene.spawn(thug, 'Repeated thug wave', repeatedFromRight);
        } while (yield scene.repeatThrough('dribbler-fight'));

        yield* scene.focus('Dribbler checkpoint guard', function* (focus) {
          const guard = yield* focus.spawn(dribbler, 'Dribbler checkpoint guard');

          yield focus.defeated(guard);
        });
        // Stragglers time out and Shorty follows before the checkpoint is earned.
        scene.triggerEnemyTimeouts();
        yield* scene.spawn(shorty, 'Checkpoint shorty');
      },
    },
    {
      at: 56.65,
      timePenaltySeconds: 40,
      // The last gate holds ten columns early.
      gate: 95.71,
      *play(scene) {
        yield* scene.spawn(granny, 'Final granny', fromLeft);
        do {
          yield* scene.spawn(thug, 'Slow thug wave', slowFromRight);
        } while (yield scene.repeatThrough('biker-finale'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(biker, 'Final biker');
      },
    },
  ],
});
