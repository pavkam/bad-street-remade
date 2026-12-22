import { dustKick, earClap, kneeDrive } from '../units/player.js';
import { dribbler } from '../units/enemies/dribbler.js';
import { gorilla } from '../units/enemies/gorilla.js';
import { granny } from '../units/enemies/granny.js';
import { thug } from '../units/enemies/thug.js';
import { pimp } from '../units/enemies/pimp.js';
import { streetGirl } from '../units/enemies/street-girl.js';
import {
  fromLeft,
  fromRight,
  marginFromRight,
  panorama,
  patrolling,
  repeatedFromRight,
  street,
} from './engine/index.js';
import moonAlley from '../../assets/graphics/panoramas/moon-alley.png';
import lanterns from '../../assets/graphics/panoramas/lanterns.png';
import noodleBar from '../../assets/graphics/panoramas/noodle-bar.png';
import mirrors from '../../assets/graphics/panoramas/mirrors.png';
import toScrap from '../../assets/graphics/panoramas/to-scrap.png';

/**
 * The Strip, between the Ritz and the scrapyard. A stand-in: the scenery is borrowed from other
 * streets and the cast is the old one, until the night clubs and their regulars are drawn.
 */
export const theStrip = street({
  units: [thug, dribbler, gorilla, granny, pimp, streetGirl],
  timeLimitSeconds: 150,
  enemyReach: 64,
  fastMomentum: true,
  attacks: { up: earClap, forward: kneeDrive, back: dustKick },
  panorama: panorama('the-strip', moonAlley, lanterns, noodleBar, mirrors, toScrap),
  marks: [
    { id: 'dribbler', percent: 37.7 },
    { id: 'gorilla-fight', percent: 56 },
    { id: 'granny-and-thugs', percent: 72 },
    { id: 'last-dribbler', percent: 90 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(thug, 'Margin thug', marginFromRight);
        yield* scene.spawn(granny, 'Opening granny', fromRight);
        yield* scene.arriveAt('dribbler');
        yield* scene.spawn(pimp, 'Pimp');
        yield* scene.spawn(streetGirl, 'Girl from behind', fromLeft);
        yield* scene.arriveAt('gorilla-fight');
        yield* scene.focus('Gorilla checkpoint guard', function* (focus) {
          const guard = yield* focus.spawn(gorilla, 'Gorilla checkpoint guard');

          yield focus.defeated(guard);
        });
      },
    },
    {
      at: 28.6,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.spawn(streetGirl, 'Checkpoint girl', fromRight);
        yield* scene.spawn(gorilla, 'Patrolling gorilla', patrolling);
        yield scene.waitPast('granny-and-thugs');
        yield* scene.spawn(granny, 'Granny', fromLeft);
        do {
          yield* scene.spawn(thug, 'Repeated thug wave', repeatedFromRight);
        } while (yield scene.repeatThrough('last-dribbler'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(pimp, 'Last pimp');
        yield* scene.spawn(streetGirl, 'Last girl', fromRight);
      },
    },
  ],
});
