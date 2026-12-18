import { gorillaAttack } from '../projectiles/gorilla-attack.js';
import { UnitKind } from '../kinds.js';
import { UnitSize } from '../unit-size.js';
import { ENTER_FROM_RIGHT_X } from '../../streets/landmarks.js';
import { Interruption } from '../state.js';
import { landing } from '../../sounds/index.js';
import { SoundPriority } from '../sound-priority.js';
import { Impact } from '../impact.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { Fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { enterFacingLeftAt } from '../../streets/entry.js';
import { Band, body, Span } from '../shared/bodies.js';
import { step } from '../shared/frames.js';
import { poseSheet } from '../shared/pose-sheet.js';
import type { UnitSequence } from '../unit-script.js';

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
// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- heights, one per frame
const JUMP_RISE = [19, 10, 6, 3, 2, 0] as const;

/** Walks at the player and swings his arms, or jumps on the spot, throws a banana and leaps at him. */
class Gorilla extends Fighter {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.approach(),
    [SpawnBehavior.Patrol]: () => this.boundaryApproach(),
  };

  protected *approach(): UnitSequence {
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

  protected *walk(): UnitSequence {
    yield this.presentFrame(step(poses.WalkBent, { milliseconds: 167, shift: 2, speed: 3 }));
    yield this.presentFrame(step(poses.KnuckleStand, { milliseconds: 167, ground: true }));
    yield this.presentFrame(step(poses.WalkTall, { milliseconds: 167 }));
  }

  protected *nearAttack(): UnitSequence {
    yield this.presentFrame(step(poses.KnuckleStand, { milliseconds: 111 }));
    yield* this.projectileAttack();
    this.face('reverse');

    do {
      yield* this.walk();
    } while (this.carriedCountLeft(RETREAT_WALKS));

    yield this.refresh();
  }

  protected *boundaryApproach(): UnitSequence {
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
  private *stalk(): UnitSequence {
    for (;;) {
      if (this.isPlayerWithinMarginalReach()) {
        yield this.presentFrame(step(poses.KnuckleStand));
        yield* this.projectileAttack();
        this.face('reverse');
      }

      yield* this.walk();
    }
  }

  protected *boundaryTurn(): UnitSequence {
    this.face('partner');
    yield this.presentFrame(step(poses.KnuckleStand, { ground: true, stop: true }));
    yield this.refresh();
  }

  /** The arms are a unit of their own, launched for each swing. */
  protected *projectileAttack(): UnitSequence {
    this.setInterruption(Interruption.ByHitsOnly);
    this.face('partner');
    this.keepArmsSwinging();
    yield this.presentFrame(step(poses.KnuckleStand, { stop: true }));

    while (
      this.launch({
        kind: UnitKind.GorillaAttack,
        behavior: SpawnBehavior.LinkedAttack,
        xOffset: 48,
        yOffset: 41,
        inheritFacing: true,
      })
    ) {
      yield this.presentFrame(step(poses.KnuckleStand));
      yield this.presentFrame(step(poses.ArmDrawn, { milliseconds: 167 }));
      yield this.presentFrame(step(poses.ArmExtended, { milliseconds: 167 }));

      if (!this.carriedCountLeft(ARM_SWINGS)) {
        break;
      }
    }

    this.letArmsEnd();
    yield this.presentFrame(step(poses.KnuckleStand));
  }

  /** Jumps on the spot and throws a banana from the top of the jump. */
  protected *jumpAttack(): UnitSequence {
    yield this.presentFrame(step(poses.KnuckleStand, { stop: true }));

    if (this.changeSize({ size: UnitSize.Tall })) {
      this.setInterruption(Interruption.ByNothing);
      yield* this.rise();
      this.launch({
        kind: UnitKind.GorillaAttack,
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

  protected *leap(): UnitSequence {
    yield this.presentFrame(step(poses.KnuckleStand, { speed: 7.5 }));
    this.setInterruption(Interruption.ByNothing);

    if (this.changeSize({ size: UnitSize.Tall })) {
      yield* this.rise();
      yield* this.comeDown();
    }

    this.setInterruption(Interruption.ByAnything);
  }

  private *rise(): UnitSequence {
    yield this.presentFrame(step(poses.LeapExtended, { ground: true }));
    yield this.presentFrame(step(poses.LeapTucked));
    yield* this.presentFrames(JUMP_RISE.map((shift) => step(poses.LeapTucked, { shift })));
  }

  /** The street shakes where he lands. */
  private *comeDown(): UnitSequence {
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

/** He enters this far nearer the street than the usual entry from the right. */
const ENTRY_NEARER_UNITS = 20;

/** The gorilla comes in from the right edge. */
export const gorilla = enemy({
  name: UnitKind.Gorilla,
  // He is not lifted.
  attributes: { health: 5, timeoutMilliseconds: 80000, unanswered: [Impact.Lift] },
  poses: sheet,
  enters: {
    right: { entry: enterFacingLeftAt(ENTER_FROM_RIGHT_X - ENTRY_NEARER_UNITS) },
  },
  companions: [gorillaAttack],
  unit: () => Gorilla,
});
