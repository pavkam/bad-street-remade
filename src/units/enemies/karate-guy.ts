import { karateHands } from '../projectiles/karate-hands.js';
import { UnitKind } from '../kinds.js';
import { Interruption, partnerOf } from '../state.js';
import { Impact } from '../impact.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { Fighter } from './fighter.js';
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
class KarateGuy extends Fighter {
  static readonly hits = {
    /** Bumped by his rolling walk. */
    roll: hit(Impact.Lift, { height: 30, near: 10, far: 40, damage: 2 }),
  };

  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.approach(),
    [SpawnBehavior.Patrol]: () => this.patrol(),
  };

  protected *approach(): UnitSequence {
    this.react('always', () => this.isPlayerWithinMarginalReach(), {
      create: () => this.nearAttack(),
    });

    for (;;) {
      yield* this.walk();
    }
  }

  protected *nearAttack(): UnitSequence {
    if (this.chance(ROLL_INSTEAD_PERCENT)) {
      yield* this.patrol();

      return;
    }

    this.face('forward');
    yield this.presentFrame(step(poses.ThrowCrouch, { milliseconds: 111 }));
    yield this.presentFrame(step(poses.ThrowCrouch, { stop: true }));
    yield this.presentFrame(step(poses.Standing, { milliseconds: 111 }));
    yield* this.firstProjectile();
    yield* this.secondProjectile();
    yield this.presentFrame(step(poses.Standing, { milliseconds: 222 }));
    yield* this.firstProjectile();
    yield* this.secondProjectile();
    yield this.presentFrame(step(poses.Standing, { milliseconds: 111 }));
    yield this.presentFrame(step(poses.ThrowCrouch, { milliseconds: 111 }));
    yield* this.walk();
    yield* this.walk();
    yield this.refresh();
  }

  protected *patrol(): UnitSequence {
    for (;;) {
      this.face('partner');
      yield* this.walk();
      yield* this.walk();
      yield* this.walk();
      this.react('always', () => this.isPlayerWithinMarginalReach(), {
        create: () => this.linkedAttack(),
      });
    }
  }

  protected *linkedAttack(): UnitSequence {
    if (this.partnerAllowsFollowup()) {
      this.face('forward');
      yield this.presentFrame(step(poses.ThrowCrouch, { milliseconds: 111 }));
      yield this.presentFrame(step(poses.ThrowCrouch, { milliseconds: 111, stop: true }));
      yield* this.firstProjectile();
      yield* this.secondProjectile();
      yield* this.firstProjectile();
      yield* this.secondProjectile();
      yield this.presentFrame(step(poses.Standing, { milliseconds: 111 }));
      yield this.presentFrame(step(poses.ThrowCrouch, { milliseconds: 111 }));
      this.face('reverse');
    }

    this.face('partner');
    yield* this.walk();
    this.face('partner');
    yield* this.walk();
    yield this.refresh();
  }

  /** One roll, which bumps whoever is in its way. */
  protected *walk(): UnitSequence {
    const bump = KarateGuy.hits.roll;

    this.face('forward');
    yield this.presentFrame(step(poses.RollSide, { milliseconds: 111, speed: 9 }));
    yield this.presentFrame(step(poses.RollTucked, { milliseconds: 111 }));
    this.strike(bump);
    this.face('backward');
    yield this.presentFrame(step(poses.RollSide, { milliseconds: 111 }));
    this.strike(bump);
    yield this.presentFrame(step(poses.RollFront, { milliseconds: 111 }));
    this.strike(bump);
  }

  protected *firstProjectile(): UnitSequence {
    yield* this.fireBlast(SpawnBehavior.Default, poses.Block);
  }

  protected *secondProjectile(): UnitSequence {
    yield* this.fireBlast(SpawnBehavior.SecondaryImpact, poses.Strike);
  }

  /** A blast that cannot spawn leaves the fighter rolling at the player until a reaction takes over. */
  private *fireBlast(behavior: SpawnBehavior, followThrough: Pose): UnitSequence {
    yield this.presentFrame(step(poses.Standing));

    const launched = this.launch({
      kind: UnitKind.KarateHands,
      behavior,
      xOffset: 48,
      yOffset: 41,
      inheritFacing: true,
    });

    if (!launched) {
      this.react('always', () => this.isPlayerWithinMarginalReach(), {
        create: () => this.nearAttack(),
      });

      for (;;) {
        yield* this.walk();
      }
    }

    yield this.presentFrame(step(poses.Standing));
    yield this.presentFrame(step(followThrough, { milliseconds: 111 }));
  }

  protected override *whenTimedOut(): UnitSequence {
    for (;;) {
      this.setInterruption(Interruption.ByNothing);
      this.face('left');

      this.roamFreely();

      if (this.isInExitBand()) {
        yield this.remove();

        return;
      }

      yield* this.walk();
    }
  }

  /** Use the target’s last selected action, even while a new request is pending. */
  partnerAllowsFollowup(): boolean {
    return (
      this.game.units.unitOf(partnerOf(this.state))?.control.lastSelection?.allowsLinkedFollowup ??
      true
    );
  }
}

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
  unit: () => KarateGuy,
});
