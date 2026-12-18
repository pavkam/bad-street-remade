// A street written from docs/authoring-streets.md alone, to see whether the guide is enough: the grey
// stoops' picture and restart points, a minute on the clock and no enemy, so a player who only walks
// right reaches the end gate. Where it stands in the order is the caller's.
import { CombinationStrike, ForwardStrike, Sweep } from 'badstr/units/player/actions/index.js';
import type { EnemyCast } from 'badstr/units/entry.js';
import greyStoops from '../../assets/graphics/panoramas/street-1.png';
import { Street } from 'badstr/streets/engine/index.js';

/** The street; `id` and `nextId` place it in the list of streets, `enemy` is the one that walks in. */
export function promenadeStreet(id: number, nextId: number, enemy?: EnemyCast): Street {
  return new Street({
    id,
    nextId,
    timeLimitSeconds: 60,
    enemyReach: 60,
    attacks: { up: CombinationStrike, forward: ForwardStrike, back: Sweep },
    panorama: greyStoops,
    marks: [{ id: 'halfway', percent: 50 }],
    checkpoints: [
      {
        *play(scene) {
          if (enemy) {
            yield* scene.spawn(enemy, 'Stomper', { from: 'right' });
          }

          yield* scene.arriveAt('halfway');
        },
      },
      {
        at: 34.48,
        timePenaltySeconds: 30,
        *play() {
          // Nothing to do: the street ends when the camera is at the gate.
        },
      },
    ],
  });
}
