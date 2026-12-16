import { ActorKind } from './kinds.js';
import { ActorSize } from '../playfield/actor-size.js';
import { Interruption, partnerOf } from '../playfield/slots.js';
import { Impact, SpawnBehavior } from './action.js';
import type { ActorSequence, Starts } from './actor.js';
import { CombatantActor } from './combatant.js';
import { EffectActor } from './effect.js';
import { companion, enemy } from './enemy.js';
import { hit, InteractionId } from './interactions.js';
import { Band, body, Span, UNTOUCHABLE } from './shared/bodies.js';
import { step } from './shared/frames.js';
import { type Pose, poseSheet } from './shared/pose-sheet.js';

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

const handsSheet = poseSheet('karate-hands', {
  Diagonal: {
    anchor: 24,
    hurt: UNTOUCHABLE,
    bottomInset: 14,
  },
  Horizontal: {
    anchor: 24,
    hurt: UNTOUCHABLE,
    bottomInset: 4,
  },
});
const { poses } = sheet;

/** How often, in percent, he keeps rolling at the player instead of firing his hands. */
const ROLL_INSTEAD_PERCENT = 5;

/** Rolls at the player, then stands up and fires two pairs of blasts from his hands. */
class KarateGuyActor extends CombatantActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.approach(),
    [SpawnBehavior.Patrol]: () => this.patrol(),
  };

  /** Not lifted, staggered or knocked back. */
  protected override readonly unanswered = [Impact.Lift, Impact.Stagger, Impact.Knockback];

  protected *approach(): ActorSequence {
    this.react('always', () => this.isPlayerWithinMarginalReach(), {
      create: () => this.nearAttack(),
    });

    for (;;) {
      yield* this.walk();
    }
  }

  protected *nearAttack(): ActorSequence {
    if (this.chance(ROLL_INSTEAD_PERCENT)) {
      yield* this.patrol();

      return;
    }

    this.face('forward');
    yield this.presentFrame(step(poses.ThrowCrouch, { hold: 2 }));
    yield this.presentFrame(step(poses.ThrowCrouch, { stop: true }));
    yield this.presentFrame(step(poses.Standing, { hold: 2 }));
    yield* this.firstProjectile();
    yield* this.secondProjectile();
    yield this.presentFrame(step(poses.Standing, { hold: 4 }));
    yield* this.firstProjectile();
    yield* this.secondProjectile();
    yield this.presentFrame(step(poses.Standing, { hold: 2 }));
    yield this.presentFrame(step(poses.ThrowCrouch, { hold: 2 }));
    yield* this.walk();
    yield* this.walk();
    yield this.refresh();
  }

  protected *patrol(): ActorSequence {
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

  protected *linkedAttack(): ActorSequence {
    if (this.partnerAllowsFollowup()) {
      this.face('forward');
      yield this.presentFrame(step(poses.ThrowCrouch, { hold: 2 }));
      yield this.presentFrame(step(poses.ThrowCrouch, { hold: 2, stop: true }));
      yield* this.firstProjectile();
      yield* this.secondProjectile();
      yield* this.firstProjectile();
      yield* this.secondProjectile();
      yield this.presentFrame(step(poses.Standing, { hold: 2 }));
      yield this.presentFrame(step(poses.ThrowCrouch, { hold: 2 }));
      this.face('reverse');
    }

    this.face('partner');
    yield* this.walk();
    this.face('partner');
    yield* this.walk();
    yield this.refresh();
  }

  /** One roll, which bumps whoever is in its way. */
  protected *walk(): ActorSequence {
    const bump = { definition: InteractionId.Roll, contactAhead: null };

    this.face('forward');
    yield this.presentFrame(step(poses.RollSide, { hold: 2, speed: 9 }));
    yield this.presentFrame(step(poses.RollTucked, { hold: 2 }));
    this.strike(bump);
    this.face('backward');
    yield this.presentFrame(step(poses.RollSide, { hold: 2 }));
    this.strike(bump);
    yield this.presentFrame(step(poses.RollFront, { hold: 2 }));
    this.strike(bump);
  }

  protected *firstProjectile(): ActorSequence {
    yield* this.fireBlast(SpawnBehavior.Default, poses.Block);
  }

  protected *secondProjectile(): ActorSequence {
    yield* this.fireBlast(SpawnBehavior.SecondaryImpact, poses.Strike);
  }

  /** A blast that cannot spawn leaves the fighter rolling at the player until a reaction takes over. */
  private *fireBlast(behavior: SpawnBehavior, followThrough: Pose): ActorSequence {
    yield this.presentFrame(step(poses.Standing));

    const launched = this.launch({
      kind: ActorKind.KarateHands,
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
    yield this.presentFrame(step(followThrough, { hold: 2 }));
  }

  protected override *whenTimedOut(): ActorSequence {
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
      this.game.actors.get(partnerOf(this.state).index)?.control.lastSelection
        ?.allowsLinkedFollowup ?? true
    );
  }
}

/** The blast of his hands: it strikes twice where it stands, and is gone when he does something else. */
class KarateHandsActor extends EffectActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.firstLinkedImpact(),
    [SpawnBehavior.SecondaryImpact]: () => this.secondLinkedImpact(),
  };

  protected *firstLinkedImpact(): ActorSequence {
    yield* this.blast(handsSheet.poses.Diagonal, InteractionId.DiagonalBlast);
  }

  protected *secondLinkedImpact(): ActorSequence {
    yield* this.blast(handsSheet.poses.Horizontal, InteractionId.HorizontalBlast);
  }

  private *blast(pose: Pose, definition: InteractionId): ActorSequence {
    const hands = { definition, contactAhead: null };

    this.setInterruption(Interruption.ByNothing);
    this.react('always', () => !this.partnerCommandMatches(), {
      create: () => this.finishLinkedImpact(),
    });
    yield this.presentFrame(step(pose));
    this.strike(hands);
    yield this.presentFrame(step(pose));
    this.strike(hands);
    yield this.remove();
  }

  protected *finishLinkedImpact(): ActorSequence {
    yield this.remove();
  }
}

/** The karate guy rolls in from the right edge. */
export const karateGuy = enemy({
  name: ActorKind.KarateGuy,
  size: ActorSize.Ordinary,
  poses: sheet,
  enters: { right: { health: 4, timeoutFrames: 1280 } },
  hits: {
    [InteractionId.Roll]: hit(Impact.Lift, { height: 30, near: 10, far: 40, damage: 2 }),
    [InteractionId.DiagonalBlast]: hit(Impact.Combination, {
      height: 32,
      near: 0,
      far: 32,
      damage: 2,
    }),
    [InteractionId.HorizontalBlast]: hit(Impact.Combination, {
      height: 32,
      near: 0,
      far: 32,
      damage: 1,
    }),
  },
  companions: [
    companion({
      name: ActorKind.KarateHands,
      size: ActorSize.Prop,
      poses: handsSheet,
      health: 3,
      actor: () => KarateHandsActor,
    }),
  ],
  actor: () => KarateGuyActor,
});
