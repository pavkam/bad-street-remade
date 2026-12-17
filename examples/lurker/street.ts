// A street of its own, written from docs/authoring-streets.md: the brick rowhouses' picture and
// restart points, a ninety-second limit, and the Lurker (lurker.ts) as its cast. Where it stands in
// the order is the caller's: a test puts it eleventh, the page first.
import { CombinationStrike, ForwardStrike, Sweep } from 'badstr/units/player/actions/index.js';
import { mafioso } from 'badstr/units/enemies/mafioso.js';
import type { DeclaredEnemy } from 'badstr/units/declaration.js';
import { fromRight, rushFromRight } from 'badstr/streets/entry.js';
import { Street } from 'badstr/streets/street.js';
import brickRowhouses from '../../assets/graphics/panoramas/street-2.png';

/** The street for a Lurker family (the pictures it needs are decoded by the caller). */
export function lurkerStreet(enemy: DeclaredEnemy, id: number, nextId: number): Street {
  const lurker = enemy.cast;

  return new Street({
    id,
    nextId,
    timeLimitSeconds: 90,
    enemyReach: 60,
    attacks: { up: CombinationStrike, forward: ForwardStrike, back: Sweep },
    panorama: brickRowhouses,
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
          yield* scene.spawn(mafioso.cast, 'Escort', rushFromRight);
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
          yield* scene.spawn(mafioso.cast, 'Late mafioso', rushFromRight);
          yield* scene.arriveAt('last');
          yield* scene.spawn(lurker, 'Last lurker', fromRight);
        },
      },
    ],
  });
}
