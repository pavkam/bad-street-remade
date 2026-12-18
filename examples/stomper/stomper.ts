// An enemy written from docs/authoring-enemies.md alone: the Stomper walks at the player and stamps
// when close. Its pictures, its two moves, its one hit and its one sound are its own.
import { Fighter } from 'badstr/units/enemies/fighter.js';
import { enemy } from 'badstr/units/declaration.js';
import { hit } from 'badstr/units/hit.js';
import { Impact } from 'badstr/units/impact.js';
import { step } from 'badstr/units/shared/frames.js';
import { SoundPriority } from 'badstr/units/sound-priority.js';
import { play, track } from 'badstr/audio/index.js';
import type { UnitSequence } from 'badstr/units/unit-script.js';

/** How close the player must come (world units) for the stomper to stomp. */
const STOMP_REACH = 60;

/** The stamp: two low notes. */
export const thud = track([
  function* () {
    yield play('C2', 83);
    yield play('G1', 250);
  },
]);

export const stomper = enemy({
  name: 'stomper',
  // The pictures are stomper/stand, walk, stomp, hurt and down; a pose states only what its picture cannot tell.
  poses: { Stand: {}, Walk: {}, Stomp: {}, Hurt: {}, Down: {} },
  fighter: { stand: 'Stand', hurt: 'Hurt', fallen: 'Down' },
  attributes: { health: 2, timeoutMilliseconds: 26667 },
  enters: { right: {} },

  unit: ({ poses }) => {
    const stride = [
      step(poses.Stand, { milliseconds: 167, ground: true, speed: 3 }),
      step(poses.Walk, { milliseconds: 167 }),
    ];

    return class Stomper extends Fighter {
      static readonly hit = hit(Impact.Combination, { height: 40, near: 10, far: 60, damage: 1 });

      *begin(): UnitSequence {
        this.face('partner');
        this.react('interruptible', () => this.horizontalPlayerDistance() < STOMP_REACH, {
          create: () => this.stomp(),
        });

        for (;;) {
          yield* this.presentFrames(stride);
        }
      }

      *stomp(): UnitSequence {
        yield this.presentFrame(step(poses.Stand, { milliseconds: 333, stop: true }));
        // With the priority of a jump: it does not cut across one, nor one across it.
        this.sound(thud, SoundPriority.jump, 'the stomper stamps');
        this.strike(Stomper.hit);
        yield this.presentFrame(step(poses.Stomp, { milliseconds: 444 }));
        yield this.refresh();
      }
    };
  },
});
