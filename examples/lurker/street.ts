// A street of its own, written from docs/authoring-streets.md: five blocks of the zoo, a restart
// point, a ninety-second limit, and the Lurker (lurker.ts) as its cast. Where it stands in
// the order is the caller's: a test puts it eleventh, the page first.
import { headbutt, punchCombo, spinKick } from 'badstr/units/player.js';
import { thug } from 'badstr/units/enemies/thug.js';
import { lurker } from './lurker.js';
import { fromRight, panorama, rushFromRight, street } from 'badstr/streets/engine/index.js';
import parkBench from '../../assets/graphics/panoramas/park-bench.png';
import zooGate from '../../assets/graphics/panoramas/zoo-gate.png';
import bentBars from '../../assets/graphics/panoramas/bent-bars.png';
import snackCart from '../../assets/graphics/panoramas/snack-cart.png';
import toWash from '../../assets/graphics/panoramas/to-wash.png';

/** A street with two entrances, a guard fight and a shared escort. */
export const lurkerStreet = street({
  units: [lurker, thug],
  timeLimitSeconds: 90,
  enemyReach: 60,
  attacks: { up: punchCombo, forward: headbutt, back: spinKick },
  panorama: panorama('lurker-walk', parkBench, zooGate, bentBars, snackCart, toWash),
  marks: [
    { id: 'first', percent: 20 },
    { id: 'second', percent: 45 },
    { id: 'restart-fight', percent: 60 },
    { id: 'last', percent: 85 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(lurker, 'Lone lurker', fromRight);
        yield* scene.arriveAt('first');
        yield* scene.spawn(lurker, 'First lurker', fromRight);
        yield* scene.spawn(thug, 'Escort', rushFromRight);
        yield* scene.arriveAt('second');
        yield* scene.spawn(lurker, 'Second pair lurker', fromRight);
        yield* scene.arriveAt('restart-fight');
        yield* scene.focus('Guard lurker', function* (focus) {
          const guard = yield* focus.spawn(lurker, 'Guard lurker', fromRight);

          yield focus.defeated(guard);
        });
      },
    },
    {
      at: 41.89,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.spawn(lurker, 'Late lurker', fromRight);
        yield* scene.spawn(thug, 'Late thug', rushFromRight);
        yield* scene.arriveAt('last');
        yield* scene.spawn(lurker, 'Last lurker', fromRight);
      },
    },
  ],
});
