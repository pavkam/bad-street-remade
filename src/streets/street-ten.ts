import { jumpKick, raisedStrike } from '../units/player.js';
import { basketBaller } from '../units/enemies/basket-baller.js';
import { fatty } from '../units/enemies/fatty.js';
import { granny } from '../units/enemies/granny.js';
import { mafioso } from '../units/enemies/mafioso.js';
import { motorcyclist } from '../units/enemies/motorcyclist.js';
import { scalper } from '../units/enemies/scalper.js';
import { fromRight, marginFromRight, repeatedFromRight, street } from './engine/index.js';
import streetPicture from '../../assets/graphics/panoramas/street-10.png';

export const tenthStreet = street({
  units: [mafioso, granny, basketBaller, motorcyclist, scalper, fatty],
  timeLimitSeconds: 150,
  enemyReach: 64,
  fastMomentum: true,
  attacks: { up: jumpKick, forward: raisedStrike, upForward: jumpKick },
  panorama: streetPicture,
  marks: [
    { id: 'basket-baller-wave', percent: 21.46 },
    { id: 'motorcyclist-fight', percent: 40.34 },
    { id: 'motorcyclist-wave', percent: 42.49 },
    { id: 'basket-baller-fight', percent: 73.82 },
    { id: 'motorcyclist-finale', percent: 93.56 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(mafioso, 'Opening mafioso', repeatedFromRight);
        yield* scene.spawn(granny, 'Opening granny', fromRight);
        yield* scene.arriveAt('basket-baller-wave');
        yield* scene.spawn(basketBaller, 'Basket baller');
        do {
          yield* scene.spawn(mafioso, 'Margin mafioso wave', marginFromRight);
        } while (yield scene.repeatThrough('motorcyclist-fight'));

        yield* scene.focus('Checkpoint motorcyclist', function* (focus) {
          const guard = yield* focus.spawn(motorcyclist, 'Checkpoint motorcyclist');

          yield focus.defeated(guard);
        });
        // The scalper arrives after scrolling resumes, and only then is the checkpoint earned.
        yield* scene.spawn(scalper, 'Checkpoint scalper');
      },
    },
    {
      at: 23.18,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.arriveAt('motorcyclist-wave');
        do {
          yield* scene.spawn(motorcyclist, 'Motorcyclist wave');
        } while (yield scene.repeatThrough('basket-baller-fight'));

        yield* scene.focus('Margin mafioso', function* (focus) {
          yield* focus.spawn(mafioso, 'Margin mafioso', marginFromRight);
          yield* focus.spawn(mafioso, 'Repeated mafioso', repeatedFromRight);
          yield* focus.spawn(basketBaller, 'Basket baller checkpoint guard');
          yield focus.waitForEnemies(basketBaller, 'Clear the basket baller');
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
        yield* scene.spawn(mafioso, 'Final mafioso', repeatedFromRight);
        yield* scene.spawn(granny, 'Final granny', fromRight);
        do {
          yield* scene.spawn(motorcyclist, 'Motorcyclist wave');
        } while (yield scene.repeatThrough('motorcyclist-finale'));

        yield* scene.spawn(basketBaller, 'Final basket baller');
        yield* scene.spawn(fatty, 'Final fatty');
        yield* scene.spawn(mafioso, 'Final repeated mafioso', repeatedFromRight);
        yield* scene.spawn(mafioso, 'Final margin mafioso', marginFromRight);
        yield* scene.spawn(motorcyclist, 'First closing motorcyclist');
        yield* scene.spawn(motorcyclist, 'Second closing motorcyclist');
      },
    },
  ],
});
