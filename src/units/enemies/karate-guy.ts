import { startSwing } from './swing.js';
import { UnitKind } from '../kinds.js';
import { Interruption, partnerOf } from '../state.js';
import { Impact } from '../impact.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { hit, type Hit } from '../hit.js';
import { Band, body, Span } from '../shared/bodies.js';
import { step } from '../shared/frames.js';
import type { Pose } from '../shared/pose-sheet.js';
import type { UnitSequence } from '../unit-script.js';

/** How often, in percent, he keeps rolling at the player instead of firing his hands. */
const ROLL_INSTEAD_PERCENT = 5;

/** The karate guy rolls in from the right edge. */
export const karateGuy = enemy({
  name: UnitKind.KarateGuy,
  // He is not lifted, staggered or knocked back.
  attributes: {
    health: 4,
    timeoutMilliseconds: 71111,
    unanswered: [Impact.Lift, Impact.Stagger, Impact.Knockback],
  },
  poses: {
    RollSide: {},
    RollTucked: {},
    RollFront: {},
    Hidden: {
      anchor: 48,
      hurt: body(Span.broad, Band.low),
      picture: null,
    },
    Standing: { hurt: body(Span.broad, Band.standing), bearing: 2 },
    Grounded: {},
    ThrowCrouch: { hurt: body(Span.broad, Band.standing), bottomInset: 16 },
    DiagonalBlast: { hurt: body(Span.broad, Band.standing) },
    HorizontalBlast: { hurt: body(Span.broad, Band.standing), bearing: 8 },
    Strike: { hurt: body(Span.broad, Band.standing), bearing: 8 },
  },
  reactions: {
    stance: 'RollSide',
    walkSecond: 'RollTucked',
    walkThird: 'RollFront',
    recoil: 'Standing',
    grounded: 'Grounded',
    reel: 'ThrowCrouch',
    head: 'Strike',
  },
  pictureOptions: { common: { anchor: 48, hurt: body(Span.broad, Band.low) } },
  enters: { right: {} },
  hits: {
    diagonal: hit(Impact.Combination, { height: 32, near: 0, far: 32, damage: 2 }),
    horizontal: hit(Impact.Combination, { height: 32, near: 0, far: 32, damage: 1 }),
    /** Bumped by his rolling walk. */
    roll: hit(Impact.Lift, { height: 30, near: 10, far: 40, damage: 2 }),
  },
  /** Rolls at the player, then stands up and fires two pairs of blasts from his hands. */
  unit: ({ poses, hits }) =>
    fighter((base) => {
      const starts: Starts = {
        [SpawnBehavior.Default]: () => actor.approach(),
        [SpawnBehavior.Patrol]: () => actor.patrol(),
      };
      const actor = Object.assign(base, {
        starts,

        *approach(): UnitSequence {
          actor.react('always', {
            when: () => actor.isPlayerWithinMarginalReach(),
            play: () => actor.nearAttack(),
          });

          for (;;) {
            yield* actor.walk();
          }
        },

        *nearAttack(): UnitSequence {
          if (actor.chance(ROLL_INSTEAD_PERCENT)) {
            yield* actor.patrol();

            return;
          }

          actor.face('forward');
          yield actor.presentFrame(step(poses.ThrowCrouch, { milliseconds: 111 }));
          yield actor.presentFrame(step(poses.ThrowCrouch, { stop: true }));
          yield actor.presentFrame(step(poses.Standing, { milliseconds: 111 }));
          yield* actor.diagonalBlast();
          yield* actor.horizontalBlast();
          yield actor.presentFrame(step(poses.Standing, { milliseconds: 222 }));
          yield* actor.diagonalBlast();
          yield* actor.horizontalBlast();
          yield actor.presentFrame(step(poses.Standing, { milliseconds: 111 }));
          yield actor.presentFrame(step(poses.ThrowCrouch, { milliseconds: 111 }));
          yield* actor.walk();
          yield* actor.walk();
          yield actor.refresh();
        },

        *patrol(): UnitSequence {
          for (;;) {
            actor.face('partner');
            yield* actor.walk();
            yield* actor.walk();
            yield* actor.walk();
            actor.react('always', {
              when: () => actor.isPlayerWithinMarginalReach(),
              play: () => actor.linkedAttack(),
            });
          }
        },

        *linkedAttack(): UnitSequence {
          if (actor.partnerAllowsFollowup()) {
            actor.face('forward');
            yield actor.presentFrame(step(poses.ThrowCrouch, { milliseconds: 111 }));
            yield actor.presentFrame(step(poses.ThrowCrouch, { milliseconds: 111, stop: true }));
            yield* actor.diagonalBlast();
            yield* actor.horizontalBlast();
            yield* actor.diagonalBlast();
            yield* actor.horizontalBlast();
            yield actor.presentFrame(step(poses.Standing, { milliseconds: 111 }));
            yield actor.presentFrame(step(poses.ThrowCrouch, { milliseconds: 111 }));
            actor.face('reverse');
          }

          actor.face('partner');
          yield* actor.walk();
          actor.face('partner');
          yield* actor.walk();
          yield actor.refresh();
        },

        /** One roll, which bumps whoever is in its way. */
        *walk(): UnitSequence {
          const bump = hits.roll;

          actor.face('forward');
          yield actor.presentFrame(
            step(poses.RollSide, { milliseconds: 111, unitsPerSecond: 162 }),
          );
          yield actor.presentFrame(step(poses.RollTucked, { milliseconds: 111 }));
          actor.strike(bump);
          actor.face('backward');
          yield actor.presentFrame(step(poses.RollSide, { milliseconds: 111 }));
          actor.strike(bump);
          yield actor.presentFrame(step(poses.RollFront, { milliseconds: 111 }));
          actor.strike(bump);
        },

        *diagonalBlast(): UnitSequence {
          yield* actor.fireBlast(hits.diagonal, poses.DiagonalBlast);
        },

        *horizontalBlast(): UnitSequence {
          yield* actor.fireBlast(hits.horizontal, poses.HorizontalBlast);
        },

        /** If the shared weapon space is taken, keep rolling until a reaction takes over. */
        *fireBlast(blast: Hit, extended: Pose): UnitSequence {
          yield actor.presentFrame(step(poses.Standing));

          if (!startSwing(actor, [null, blast, blast], { releaseOnLastStroke: true })) {
            actor.react('always', {
              when: () => actor.isPlayerWithinMarginalReach(),
              play: () => actor.nearAttack(),
            });

            for (;;) {
              yield* actor.walk();
            }
          }

          yield actor.presentFrame(step(poses.Standing));
          yield actor.presentFrame(step(extended, { milliseconds: 111 }));
        },

        *whenTimedOut(): UnitSequence {
          for (;;) {
            actor.setInterruption(Interruption.ByNothing);
            actor.face('left');

            actor.roamFreely();

            if (actor.isInExitBand()) {
              yield actor.remove();

              return;
            }

            yield* actor.walk();
          }
        },

        /** Use the target’s last selected action, even while a new request is pending. */
        partnerAllowsFollowup(): boolean {
          return (
            actor.game.play.unitOf(partnerOf(actor.state))?.control.lastSelection
              ?.allowsLinkedFollowup ?? true
          );
        },
      });

      return actor;
    }),
});
