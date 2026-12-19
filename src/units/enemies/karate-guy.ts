import { karateHands } from '../projectiles/karate-hands.js';
import { UnitKind } from '../kinds.js';
import { Interruption, partnerOf } from '../state.js';
import { Impact } from '../impact.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { hit } from '../hit.js';
import { Band, body, Span } from '../shared/bodies.js';
import { step } from '../shared/frames.js';
import { type Pose, poseSheet } from '../shared/pose-sheet.js';
import type { UnitSequence } from '../unit-script.js';

const sheet = poseSheet(
  'karate-guy',
  {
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
    Block: { hurt: body(Span.broad, Band.standing) },
    Strike: { hurt: body(Span.broad, Band.standing), bearing: 8 },
  },
  {
    stance: 'RollSide',
    walkSecond: 'RollTucked',
    walkThird: 'RollFront',
    recoil: 'Standing',
    grounded: 'Grounded',
    reel: 'ThrowCrouch',
    head: 'Strike',
  },
  { common: { anchor: 48, hurt: body(Span.broad, Band.low) } },
);

const { poses } = sheet;

/** How often, in percent, he keeps rolling at the player instead of firing his hands. */
const ROLL_INSTEAD_PERCENT = 5;

/** Rolls at the player, then stands up and fires two pairs of blasts from his hands. */
const hits = {
  /** Bumped by his rolling walk. */
  roll: hit(Impact.Lift, { height: 30, near: 10, far: 40, damage: 2 }),
};
const karateGuyUnit = fighter((base) => {
  const starts: Starts = {
    [SpawnBehavior.Default]: () => actor.approach(),
    [SpawnBehavior.Patrol]: () => actor.patrol(),
  };
  const actor = Object.assign(base, {
    starts,

    *approach(): UnitSequence {
      actor.react('always', () => actor.isPlayerWithinMarginalReach(), {
        create: () => actor.nearAttack(),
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
      yield* actor.firstProjectile();
      yield* actor.secondProjectile();
      yield actor.presentFrame(step(poses.Standing, { milliseconds: 222 }));
      yield* actor.firstProjectile();
      yield* actor.secondProjectile();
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
        actor.react('always', () => actor.isPlayerWithinMarginalReach(), {
          create: () => actor.linkedAttack(),
        });
      }
    },

    *linkedAttack(): UnitSequence {
      if (actor.partnerAllowsFollowup()) {
        actor.face('forward');
        yield actor.presentFrame(step(poses.ThrowCrouch, { milliseconds: 111 }));
        yield actor.presentFrame(step(poses.ThrowCrouch, { milliseconds: 111, stop: true }));
        yield* actor.firstProjectile();
        yield* actor.secondProjectile();
        yield* actor.firstProjectile();
        yield* actor.secondProjectile();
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
      yield actor.presentFrame(step(poses.RollSide, { milliseconds: 111, speed: 9 }));
      yield actor.presentFrame(step(poses.RollTucked, { milliseconds: 111 }));
      actor.strike(bump);
      actor.face('backward');
      yield actor.presentFrame(step(poses.RollSide, { milliseconds: 111 }));
      actor.strike(bump);
      yield actor.presentFrame(step(poses.RollFront, { milliseconds: 111 }));
      actor.strike(bump);
    },

    *firstProjectile(): UnitSequence {
      yield* actor.fireBlast(SpawnBehavior.Default, poses.Block);
    },

    *secondProjectile(): UnitSequence {
      yield* actor.fireBlast(SpawnBehavior.SecondaryImpact, poses.Strike);
    },

    /** A blast that cannot spawn leaves the fighter rolling at the player until a reaction takes over. */
    *fireBlast(behavior: SpawnBehavior, followThrough: Pose): UnitSequence {
      yield actor.presentFrame(step(poses.Standing));

      const launched = actor.launch({
        kind: UnitKind.KarateHands,
        behavior,
        xOffset: 48,
        yOffset: 41,
        inheritFacing: true,
      });

      if (!launched) {
        actor.react('always', () => actor.isPlayerWithinMarginalReach(), {
          create: () => actor.nearAttack(),
        });

        for (;;) {
          yield* actor.walk();
        }
      }

      yield actor.presentFrame(step(poses.Standing));
      yield actor.presentFrame(step(followThrough, { milliseconds: 111 }));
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
        actor.game.units.unitOf(partnerOf(actor.state))?.control.lastSelection
          ?.allowsLinkedFollowup ?? true
      );
    },
  });

  return actor;
});

/** The karate guy rolls in from the right edge. */
export const karateGuy = enemy({
  name: UnitKind.KarateGuy,
  // He is not lifted, staggered or knocked back.
  attributes: {
    health: 4,
    timeoutMilliseconds: 71111,
    unanswered: [Impact.Lift, Impact.Stagger, Impact.Knockback],
  },
  poses: sheet,
  enters: { right: {} },
  companions: [karateHands],
  hits,
  unit: () => karateGuyUnit,
});
