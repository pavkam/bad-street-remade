// An enemy written from docs/authoring-enemies.md alone: the Stomper walks at the player and stamps
// when close. Its pictures, its two moves, its one hit and its one sound are its own.
import pictures from 'badstr:pictures:./pictures/stomper';
import { fighter } from 'badstr/units/enemies/fighter.js';
import { enemy } from 'badstr/units/declaration.js';
import { hit } from 'badstr/units/hit.js';
import { Impact } from 'badstr/units/impact.js';
import { step } from 'badstr/units/shared/frames.js';
import { HIT } from 'badstr/sounds/effects/cue.js';
import { renderedCue } from 'badstr/sounds/effects/index.js';
import type { UnitSequence } from 'badstr/units/unit-script.js';

/** How close the player must come (world units) for the stomper to stomp. */
const STOMP_REACH = 60;

/** The stamp: two low notes. It has no recording, so it is worked out from its score when it first sounds. */
export const thud = renderedCue(
  'thud',
  {
    parts: [
      {
        wave: 'square',
        notes: [
          { note: 'C2', ms: 83 },
          { note: 'G1', ms: 250 },
        ],
      },
    ],
  },
  HIT,
);

/** The stomper brings its own pictures, attacks and moves into any street. */
export const stomper = enemy({
  pictures,
  name: 'stomper',
  hits: {
    stomp: hit(Impact.Combination, { height: 40, near: 10, far: STOMP_REACH, damage: 1 }),
  },
  // The pictures are stomper/stand, walk, stomp, hurt and down; a pose states only what its picture cannot tell.
  poses: { Stand: {}, Walk: {}, Stomp: {}, Hurt: {}, Down: {} },
  fighter: { stand: 'Stand', hurt: 'Hurt', fallen: 'Down' },
  attributes: { health: 2, timeoutMilliseconds: 26667 },
  enters: { right: {} },

  unit: ({ poses, hits }) => {
    const stride = [
      step(poses.Stand, { milliseconds: 167, ground: true, unitsPerSecond: 54 }),
      step(poses.Walk, { milliseconds: 167 }),
    ];

    return fighter((base) => {
      const actor = Object.assign(base, {
        *begin(): UnitSequence {
          actor.face('partner');
          actor.react('interruptible', {
            when: () => actor.horizontalPlayerDistance() < STOMP_REACH,
            play: () => actor.stomp(),
          });

          for (;;) {
            yield* actor.presentFrames(stride);
          }
        },

        *stomp(): UnitSequence {
          yield actor.presentFrame(step(poses.Stand, { milliseconds: 333, stop: true }));
          actor.sound(thud, 'the stomper stamps');
          actor.strike(hits.stomp);
          yield actor.presentFrame(step(poses.Stomp, { milliseconds: 444 }));
          yield actor.refresh();
        },
      });

      return actor;
    });
  },
});
