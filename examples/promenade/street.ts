// A street written from docs/authoring-streets.md alone, to see whether the guide is enough: the grey
// stoops' picture and restart points, a minute on the clock and no enemy, so a player who only walks
// right reaches the end gate. Where it stands in the order is the caller's.
import type { EnemyCast } from 'badstr/game/entities/entry.js';
import { arriveAt, street, type Street } from 'badstr/street.js';

const halfway = 50;

/** The street; `id` and `nextId` place it in the list of streets, `enemy` is the one that walks in. */
export function promenadeStreet(id: number, nextId: number, enemy?: EnemyCast): Street {
  return street({
    id,
    nextId,
    timeLimitSeconds: 60,
    enemyReach: 60,
    fastMomentum: false,
    strikes: { family: 'combination', sweep: true },
    panorama: 'grey-stoops',
    checkpoints: [
      {
        *play(scene) {
          if (enemy) {
            yield scene.spawn(enemy, 'Stomper', { from: 'right' });
          }

          yield* arriveAt(scene, halfway);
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
