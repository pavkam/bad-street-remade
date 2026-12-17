import { ActorKind } from './kinds.js';
import { ActorSize } from './actor-size.js';
import { ENTER_FROM_RIGHT_X } from './landmarks.js';
import { Interruption } from './slots.js';
import { SoundPriority } from './sound-priority.js';
import { landing } from '../sounds/index.js';
import { Impact, SpawnBehavior } from './action.js';
import type { ActorSequence, Starts } from './actor.js';
import { CombatantActor } from './combatant.js';
import { EffectActor } from './effect.js';
import { companion, enemy } from './enemy.js';
import { enterFacingLeftAt } from './entry.js';
import { hit, InteractionId } from './interactions.js';
import { Band, body, Span, UNTOUCHABLE } from './shared/bodies.js';
import { step } from './shared/frames.js';
import { poseSheet } from './shared/pose-sheet.js';

const sheet = poseSheet(
  'gorilla',
  {
    KnuckleStand: {},
    WalkBent: {},
    WalkTall: {},
    LeapTucked: {
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      bottomInset: 42,
      picture: 'KnuckleStand',
    },
    LeapExtended: {},
    Grounded: {},
    ArmDrawn: {},
    ArmExtended: { bearing: 2 },
    Landing: {
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      bottomInset: 42,
      picture: 'WalkTall',
    },
  },
  {
    stance: 'KnuckleStand',
    walkSecond: 'WalkBent',
    walkThird: 'WalkTall',
    recoil: 'LeapExtended',
    grounded: 'Grounded',
    reel: 'ArmDrawn',
    head: 'Landing',
  },
  { common: { anchor: 48, hurt: body(Span.broad, Band.standing) } },
);

const attackSheet = poseSheet('gorilla-attack', {
  ArmLevel: { anchor: 24, hurt: UNTOUCHABLE, bottomInset: 6 },
  ArmRaised: { anchor: 24, hurt: UNTOUCHABLE },
  Banana: {
    anchor: 24,
    hurt: UNTOUCHABLE,
    bearing: 2,
    bottomInset: 20,
    height: 18,
  },
});
const { poses } = sheet;

/** He swings his arms at a player within this many world units. */
const ARMS_RANGE = 66;
/** He leaps at a player within this many world units. */
const LEAP_RANGE = 90;
/** How often, in percent, he jumps again on the spot instead of advancing on the player. */
const JUMP_AGAIN_PERCENT = 50;
const ARM_SWINGS = 3;
const RETREAT_WALKS = 3;
/** The height a jump gains in each frame: fast at first, then slower to the top. */
// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- the original's heights, one per frame
const JUMP_RISE = [19, 10, 6, 3, 2, 0] as const;

/** Walks at the player and swings his arms, or jumps on the spot, throws a banana and leaps at him. */
class GorillaActor extends CombatantActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.approach(),
    [SpawnBehavior.Patrol]: () => this.boundaryApproach(),
  };

  /** Not lifted. */
  protected override readonly unanswered = [Impact.Lift];

  protected *approach(): ActorSequence {
    for (;;) {
      this.letArmsEnd();
      this.setInterruption(Interruption.ByHitsOnly);
      this.face('partner');
      yield* this.walk();
      this.react('interruptible', () => this.isPlayerWithinProjectileRange(), {
        create: () => this.nearAttack(),
      });
    }
  }

  protected *walk(): ActorSequence {
    yield this.presentFrame(step(poses.WalkBent, { hold: 3, shift: 2, speed: 3 }));
    yield this.presentFrame(step(poses.KnuckleStand, { hold: 3, ground: true }));
    yield this.presentFrame(step(poses.WalkTall, { hold: 3 }));
  }

  protected *nearAttack(): ActorSequence {
    yield this.presentFrame(step(poses.KnuckleStand, { hold: 2 }));
    yield* this.projectileAttack();
    this.face('reverse');

    do {
      yield* this.walk();
    } while (this.carriedCountLeft(RETREAT_WALKS));

    yield this.refresh();
  }

  protected *boundaryApproach(): ActorSequence {
    this.letArmsEnd();
    this.face('partner');
    this.setInterruption(Interruption.ByHitsOnly);

    if (this.isBeyondEntryLimit()) {
      yield* this.walk();
      yield this.refresh();

      return;
    }

    for (;;) {
      yield* this.jumpAttack();

      if (this.chance(JUMP_AGAIN_PERCENT)) {
        continue;
      }

      this.react('interruptible', () => this.isBeyondEntryLimit(), {
        create: () => this.boundaryTurn(),
      });

      while (!this.isPlayerWithinLeapRange()) {
        yield* this.walk();
      }

      yield* this.leap();

      yield* this.stalk();
    }
  }

  /** Once he has leapt at the player he stalks them until a reaction takes over. */
  private *stalk(): ActorSequence {
    for (;;) {
      if (this.isPlayerWithinMarginalReach()) {
        yield this.presentFrame(step(poses.KnuckleStand));
        yield* this.projectileAttack();
        this.face('reverse');
      }

      yield* this.walk();
    }
  }

  protected *boundaryTurn(): ActorSequence {
    this.face('partner');
    yield this.presentFrame(step(poses.KnuckleStand, { ground: true, stop: true }));
    yield this.refresh();
  }

  /** The arms are an actor of their own, launched for each swing. */
  protected *projectileAttack(): ActorSequence {
    this.setInterruption(Interruption.ByHitsOnly);
    this.face('partner');
    this.keepArmsSwinging();
    yield this.presentFrame(step(poses.KnuckleStand, { stop: true }));

    while (
      this.launch({
        kind: ActorKind.GorillaAttack,
        behavior: SpawnBehavior.LinkedAttack,
        xOffset: 48,
        yOffset: 41,
        inheritFacing: true,
      })
    ) {
      yield this.presentFrame(step(poses.KnuckleStand));
      yield this.presentFrame(step(poses.ArmDrawn, { hold: 3 }));
      yield this.presentFrame(step(poses.ArmExtended, { hold: 3 }));

      if (!this.carriedCountLeft(ARM_SWINGS)) {
        break;
      }
    }

    this.letArmsEnd();
    yield this.presentFrame(step(poses.KnuckleStand));
  }

  /** Jumps on the spot and throws a banana from the top of the jump. */
  protected *jumpAttack(): ActorSequence {
    yield this.presentFrame(step(poses.KnuckleStand, { stop: true }));

    if (this.changeSize({ size: ActorSize.Tall })) {
      this.setInterruption(Interruption.ByNothing);
      yield* this.rise();
      this.launch({
        kind: ActorKind.GorillaAttack,
        behavior: SpawnBehavior.Default,
        xOffset: 24,
        yOffset: 49,
        inheritFacing: true,
      });
      yield* this.comeDown();
    }

    this.setInterruption(Interruption.ByAnything);
    yield this.presentFrame(step(poses.KnuckleStand));
  }

  protected *leap(): ActorSequence {
    yield this.presentFrame(step(poses.KnuckleStand, { speed: 7.5 }));
    this.setInterruption(Interruption.ByNothing);

    if (this.changeSize({ size: ActorSize.Tall })) {
      yield* this.rise();
      yield* this.comeDown();
    }

    this.setInterruption(Interruption.ByAnything);
  }

  private *rise(): ActorSequence {
    yield this.presentFrame(step(poses.LeapExtended, { ground: true }));
    yield this.presentFrame(step(poses.LeapTucked));
    yield* this.presentFrames(JUMP_RISE.map((shift) => step(poses.LeapTucked, { shift })));
  }

  /** The street shakes where he lands. */
  private *comeDown(): ActorSequence {
    yield this.presentFrame(step(poses.Landing));
    yield this.presentFrame(step(poses.Landing, { shift: -2 }));
    yield this.presentFrame(step(poses.Landing, { shift: -3 }));
    yield this.presentFrame(step(poses.Landing, { shift: -6 }));
    yield this.presentFrame(step(poses.Landing, { shift: -10 }));
    yield this.presentFrame(step(poses.Landing, { ground: true }));
    yield this.presentFrame(step(poses.WalkTall));
    this.sound(landing, SoundPriority.footfall, 'the gorilla lands');
    yield this.presentFrame(step(poses.WalkTall));
    this.requestBlowResponse();
    this.changeSize('previous');
  }

  private isPlayerWithinProjectileRange(): boolean {
    return this.horizontalPlayerDistance() < ARMS_RANGE;
  }

  private isPlayerWithinLeapRange(): boolean {
    return this.horizontalPlayerDistance() < LEAP_RANGE;
  }

  private requestBlowResponse(): void {
    this.game.response.requestShake();
  }

  keepArmsSwinging(): void {
    this.game.shared.armsKeepSwinging = true;
  }

  letArmsEnd(): void {
    this.game.shared.armsKeepSwinging = false;
  }
}

/** What the gorilla launches: one swing of the arms, or a banana. */
class GorillaAttackActor extends EffectActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.spinBanana(),
    [SpawnBehavior.LinkedAttack]: () => this.swingGorillaArms(),
  };

  protected *swingGorillaArms(): ActorSequence {
    const { ArmLevel, ArmRaised } = attackSheet.poses;

    this.setInterruption(Interruption.ByNothing);
    this.react('always', () => !this.shouldKeepSwinging(), {
      create: () => this.removeParticle(),
    });
    yield this.presentFrame(step(ArmLevel, { stop: true }));
    this.strike({ definition: InteractionId.Arms, contactAhead: null });
    yield this.presentFrame(step(ArmLevel, { hold: 2 }));
    yield this.presentFrame(step(ArmRaised));
    this.strike({ definition: InteractionId.Arms, contactAhead: null });
    yield this.presentFrame(step(ArmRaised, { hold: 2 }));
    yield this.remove();
  }

  /** It turns over in every frame, up and down at random, until it hits or leaves the play area. */
  protected *spinBanana(): ActorSequence {
    const spin = step(attackSheet.poses.Banana, { speed: 15 });
    const banana = { definition: InteractionId.Banana, contactAhead: null };

    this.setInterruption(Interruption.ByNothing);
    this.state.doubledLines = false;
    const phase = this.chooseRandomHeightPhase();

    this.copyPartnerMovementFacing();
    this.leaveAtScreenEdge(() => this.removeParticle());

    for (;;) {
      if (!this.isAboveHighRowLimit()) {
        this.applyRandomHeightOffsetAndResetMotionPhase(phase);
        this.face('forward');
        yield this.presentFrame(spin);

        if (!this.strike(banana) && !this.isAboveHighRowLimit()) {
          this.applyRandomHeightOffsetAndResetMotionPhase(phase);
          this.face('backward');
          yield this.presentFrame(spin);

          if (!this.strike(banana)) {
            continue;
          }
        }
      }

      yield this.remove();

      return;
    }
  }

  shouldKeepSwinging(): boolean {
    return this.game.shared.armsKeepSwinging || this.partnerCommandMatches();
  }
}

/** He enters this far nearer the street than the usual entry from the right. */
const ENTRY_NEARER_UNITS = 20;

/** The gorilla comes in from the right edge. */
export const gorilla = enemy({
  name: ActorKind.Gorilla,
  size: ActorSize.Ordinary,
  poses: sheet,
  enters: {
    right: {
      health: 5,
      entry: enterFacingLeftAt(ENTER_FROM_RIGHT_X - ENTRY_NEARER_UNITS),
      timeoutFrames: 1440,
    },
  },
  hits: {
    [InteractionId.Banana]: hit(Impact.Combination, { height: 32, near: 0, far: 24, damage: 2 }),
    [InteractionId.Arms]: hit(Impact.Combination, { height: 30, near: 0, far: 34, damage: 3 }),
  },
  companions: [
    companion({
      name: ActorKind.GorillaAttack,
      size: ActorSize.Prop,
      poses: attackSheet,
      health: 3,
      actor: () => GorillaAttackActor,
    }),
  ],
  actor: () => GorillaActor,
});
