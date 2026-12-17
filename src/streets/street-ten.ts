import { JumpKick, RaisedStrike } from '../units/player/actions/index.js';
import { basketBaller } from '../units/enemies/basket-baller.js';
import { fatty } from '../units/enemies/fatty.js';
import { granny } from '../units/enemies/granny.js';
import { mafioso } from '../units/enemies/mafioso.js';
import { motorcyclist } from '../units/enemies/motorcyclist.js';
import { scalper } from '../units/enemies/scalper.js';
import { fromRight, marginFromRight, repeatedFromRight } from './entry.js';
import streetPicture from '../../assets/graphics/panoramas/street-10.png';
import { Street } from './street.js';

export const tenthStreet = new Street({
  id: 10,
  nextId: 6,
  timeLimitSeconds: 150,
  enemyReach: 64,
  fastMomentum: true,
  attacks: { up: JumpKick, forward: RaisedStrike, upForward: JumpKick },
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
        yield* scene.spawn(mafioso.cast, 'Opening mafioso', repeatedFromRight);
        yield* scene.spawn(granny.cast, 'Opening granny', fromRight);
        yield* scene.arriveAt('basket-baller-wave');
        yield* scene.spawn(basketBaller.cast, 'Basket baller');
        do {
          yield* scene.spawn(mafioso.cast, 'Margin mafioso wave', marginFromRight);
        } while (yield scene.repeatThrough('motorcyclist-fight'));

        yield* scene.focus('Checkpoint motorcyclist', function* (focus) {
          const guard = yield* focus.spawn(motorcyclist.cast, 'Checkpoint motorcyclist');

          yield focus.defeated(guard);
        });
        // The scalper arrives after scrolling resumes, and only then is the checkpoint earned.
        yield* scene.spawn(scalper.cast, 'Checkpoint scalper');
      },
    },
    {
      at: 23.18,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.arriveAt('motorcyclist-wave');
        do {
          yield* scene.spawn(motorcyclist.cast, 'Motorcyclist wave');
        } while (yield scene.repeatThrough('basket-baller-fight'));

        yield* scene.focus('Margin mafioso', function* (focus) {
          yield* focus.spawn(mafioso.cast, 'Margin mafioso', marginFromRight);
          yield* focus.spawn(mafioso.cast, 'Repeated mafioso', repeatedFromRight);
          yield* focus.spawn(basketBaller.cast, 'Basket baller checkpoint guard');
          yield focus.waitForEnemies(basketBaller.cast, 'Clear the basket baller');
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
        yield* scene.spawn(mafioso.cast, 'Final mafioso', repeatedFromRight);
        yield* scene.spawn(granny.cast, 'Final granny', fromRight);
        do {
          yield* scene.spawn(motorcyclist.cast, 'Motorcyclist wave');
        } while (yield scene.repeatThrough('motorcyclist-finale'));

        yield* scene.spawn(basketBaller.cast, 'Final basket baller');
        yield* scene.spawn(fatty.cast, 'Final fatty');
        yield* scene.spawn(mafioso.cast, 'Final repeated mafioso', repeatedFromRight);
        yield* scene.spawn(mafioso.cast, 'Final margin mafioso', marginFromRight);
        yield* scene.spawn(motorcyclist.cast, 'First closing motorcyclist');
        yield* scene.spawn(motorcyclist.cast, 'Second closing motorcyclist');
      },
    },
  ],
});
