import { dustKick, spinKick, swingOpponent } from '../units/player.js';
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
import clubFlamingo from '../../assets/graphics/panoramas/club-flamingo.png';
import neonRow from '../../assets/graphics/panoramas/neon-row.png';
import disco from '../../assets/graphics/panoramas/disco.png';
import allNightDiner from '../../assets/graphics/panoramas/all-night-diner.png';
import tattooParlour from '../../assets/graphics/panoramas/tattoo-parlour.png';
import cabRank from '../../assets/graphics/panoramas/cab-rank.png';
import casinoDoor from '../../assets/graphics/panoramas/casino-door.png';
import toScrap from '../../assets/graphics/panoramas/to-scrap.png';

/**
 * The Strip, between the Ritz and the scrapyard, where the pimp and his girls work. A street of
 * double length: three stretches, two restart points and twice the time. Neon at night on wet
 * paving: a club, a row of bars, a disco, a diner, a tattoo parlour, a cab rank and a casino.
 */
export const theStrip = street({
  units: [thug, dribbler, gorilla, granny, pimp, streetGirl],
  timeLimitSeconds: 300,
  enemyReach: 64,
  fastMomentum: true,
  // Three restart points of its own: none comes in from the street before or goes on to the next.
  keepsRestartPointsToItself: true,
  attacks: { up: swingOpponent, forward: dustKick, back: spinKick },
  panorama: panorama(
    'the-strip',
    clubFlamingo,
    neonRow,
    disco,
    allNightDiner,
    tattooParlour,
    cabRank,
    casinoDoor,
    toScrap,
  ),
  marks: [
    { id: 'girls', percent: 17 },
    { id: 'pimp', percent: 26 },
    { id: 'gorilla-fight', percent: 34 },
    { id: 'granny-and-thugs', percent: 45 },
    { id: 'pimp-and-girl', percent: 54 },
    { id: 'bouncer-fight', percent: 64 },
    { id: 'thug-wave', percent: 74 },
    { id: 'last-pimp', percent: 89 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(thug, 'Margin thug', marginFromRight);
        yield* scene.spawn(granny, 'Opening granny', fromRight);
        yield* scene.arriveAt('girls');
        yield* scene.spawn(streetGirl, 'First girl', fromRight);
        yield* scene.spawn(streetGirl, 'Girl from behind', fromLeft);
        yield* scene.arriveAt('pimp');
        yield* scene.spawn(pimp, 'Pimp');
        yield* scene.spawn(dribbler, 'Dribbler');
        yield* scene.arriveAt('gorilla-fight');
        yield* scene.focus('Gorilla checkpoint guard', function* (focus) {
          const guard = yield* focus.spawn(gorilla, 'Gorilla checkpoint guard');

          yield focus.defeated(guard);
        });
      },
    },
    {
      // Forty columns before the gorilla's mark, where the camera stood for that fight.
      at: 19.03,
      timePenaltySeconds: 60,
      *play(scene) {
        yield* scene.spawn(streetGirl, 'Checkpoint girl', fromRight);
        yield* scene.spawn(gorilla, 'Patrolling gorilla', patrolling);
        yield scene.waitPast('granny-and-thugs');
        yield* scene.spawn(granny, 'Granny', fromLeft);
        yield* scene.spawn(thug, 'Thug with granny', fromRight);
        yield* scene.arriveAt('pimp-and-girl');
        yield* scene.spawn(pimp, 'Second pimp');
        yield* scene.spawn(streetGirl, 'His girl', fromLeft);
        yield* scene.arriveAt('bouncer-fight');
        yield* scene.focus('Bouncer checkpoint guard', function* (focus) {
          const guard = yield* focus.spawn(gorilla, 'Bouncer checkpoint guard');

          yield focus.defeated(guard);
        });
      },
    },
    {
      // Forty columns before the bouncer's mark.
      at: 49.25,
      timePenaltySeconds: 130,
      *play(scene) {
        yield* scene.spawn(dribbler, 'Dribbler after the bouncer');
        yield scene.waitPast('thug-wave');
        do {
          yield* scene.spawn(thug, 'Repeated thug wave', repeatedFromRight);
        } while (yield scene.repeatThrough('last-pimp'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(pimp, 'Last pimp');
        yield* scene.spawn(streetGirl, 'Last girl', fromRight);
      },
    },
  ],
});
