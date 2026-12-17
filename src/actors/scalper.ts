import { ActorKind } from './kinds.js';
import { ActorSize } from '../playfield/actor-size.js';
import { ENTER_FROM_RIGHT_X } from '../playfield/landmarks.js';
import { Facing } from '../playfield/motion-rules.js';
import { Interruption, type Slot } from '../playfield/slots.js';
import { type ActionSelection, Impact, SpawnBehavior } from './action.js';
import { Actor, type ActorSequence, type Starts } from './actor.js';
import { companion, enemy } from './enemy.js';
import { ENTER_FROM_LEFT, enterFacingLeftAt } from './entry.js';
import { Band, body, Span } from './shared/bodies.js';
import { step } from './shared/frames.js';
import { poseSheet } from './shared/pose-sheet.js';

// The hurt box of a pose numbered 128 or more is the box of the player's pose 128 lower: the
// original doubles the number in one byte before indexing the table, and the game really hits
// these poses by that box. Each such pose below states that box as its own.

const sheet = poseSheet(
  'scalper',
  {
    WalkUpright: { hurt: { near: 14, far: 32, floor: 76, ceiling: 116 }, bearing: 4 },
    WalkWide: { hurt: { near: 8, far: 26, floor: 74, ceiling: 122 } },
    WalkForward: { hurt: { near: 20, far: 34, floor: 28, ceiling: 78 } },
    OpenCoat: { hurt: { near: 6, far: 22, floor: 28, ceiling: 72 } },
  },
  { stance: 'WalkUpright', walkSecond: 'WalkWide', walkThird: 'WalkForward', openCoat: 'OpenCoat' },
  { common: { anchor: 48 } },
);

const invisibleSheet = poseSheet(
  'invisible-scalper',
  {
    WalkUpright: {
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      picture: null,
    },
    WalkWide: {
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      picture: null,
    },
    WalkForward: {
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      picture: null,
    },
    OpenCoat: {
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      picture: null,
    },
  },
  { stance: 'WalkUpright', walkSecond: 'WalkWide', walkThird: 'WalkForward', openCoat: 'OpenCoat' },
);

/** He stands in the middle of the screen from this place up to (not including) the end. */
const CENTER_BAND_START_X = 80;
const CENTER_BAND_END_X = 242;
/** The player is left of the middle below this. */
const CENTER_SIDE_X = 158;
/** Where he comes in again on the right. */
const RIGHT_ENTRY_X = 479;
/** The player is near him within this many world units. */
const NEAR_RANGE = 60;
/** How often, in percent, he does not try the bomb. The bomb and the heart are never both offered. */
const SKIP_BOMB_PERCENT = 25;
const WALKS = 3;
const RUNS = 3;

/**
 * Walks about until he meets the player, opens his coat and drops a bomb or a heart, then runs off.
 * The invisible one does the same without a picture, so a step names a part of the sheet, not a pose.
 */
class ScalperActor extends Actor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.patrol(),
    [SpawnBehavior.Patrol]: () => this.patrol(),
  };

  override impactResponse(impact: Impact): ActionSelection | undefined {
    switch (impact) {
      case Impact.Knockdown:
        return this.select(this.patrol.bind(this), 'impact:Knockdown', {
          facingOnRefresh: Facing.Left,
        });
      default:
        return super.impactResponse(impact);
    }
  }

  protected override *whenTimedOut(): ActorSequence {
    yield* this.patrol();
  }

  protected watchForPlayer(): void {
    this.react('always', () => this.playerEncounterTriggered(), {
      create: () => this.playerEncounter(),
    });
  }

  protected *pauseAndPatrol(): ActorSequence {
    for (;;) {
      yield this.presentFrame(step('stance', { hold: 4, stop: true }));
      yield this.presentFrame(step('stance', { hold: 4 }));

      do {
        yield* this.walk();
      } while (this.carriedCountLeft(WALKS));
    }
  }

  protected *patrol(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    this.clearLinkAndPlaceOnRight();
    this.face('partner');
    this.watchForPlayer();

    do {
      yield* this.walk();
    } while (this.carriedCountLeft(WALKS));

    yield* this.pauseAndPatrol();
  }

  protected *leaveScene(): ActorSequence {
    this.leaveAtScreenEdge(() => this.exit());

    for (;;) {
      this.face('partner');
      this.face('reverse');
      yield* this.run();
    }
  }

  protected *playerEncounter(): ActorSequence {
    if (!this.hasTimeoutEvent()) {
      if (this.forgetEncounter()) {
        do {
          this.face('partner');
          this.face('reverse');
          yield* this.run();
        } while (this.carriedCountLeft(RUNS));

        this.watchForPlayer();
        this.face('partner');
        yield* this.pauseAndPatrol();

        return;
      }

      yield this.presentFrame(step('openCoat', { hold: 2, stop: true }));

      // Both are tried, and the street has room for one of them: that is what keeps him from dropping both.
      if (!this.chance(SKIP_BOMB_PERCENT) && !this.launchBomb()) {
        yield this.presentFrame(step('openCoat', { hold: 4, stop: true }));
        yield* this.leaveScene();

        return;
      }

      this.launchHeart();
      yield this.presentFrame(step('openCoat', { hold: 4, stop: true }));
    }

    yield* this.leaveScene();
  }

  private launchBomb(): boolean {
    return this.launch({
      kind: ActorKind.Bomb,
      behavior: SpawnBehavior.Bomb,
      xOffset: 34,
      yOffset: -1,
      inheritFacing: true,
    });
  }

  private launchHeart(): boolean {
    return this.launch({
      kind: ActorKind.FlyingHeart,
      behavior: SpawnBehavior.Collectable,
      xOffset: 34,
      yOffset: -11,
      inheritFacing: true,
    });
  }

  protected *exit(): ActorSequence {
    yield this.remove();
  }

  protected *walk(): ActorSequence {
    yield this.presentFrame(step('stance', { hold: 2, speed: 3 }));
    yield this.presentFrame(step('walkSecond', { hold: 2 }));
    yield this.presentFrame(step('walkThird', { hold: 2 }));
  }

  protected *run(): ActorSequence {
    yield this.presentFrame(step('stance', { speed: 6 }));
    yield this.presentFrame(step('walkSecond'));
    yield this.presentFrame(step('walkThird'));
  }

  /**
   * RULE (the original's aliasing, pinned by tests/scalper-link.test.mjs): the link
   * and a scalper's encounter count are one byte there, so linking a scalper to a slot above 0 leaves
   * it as having had an encounter (a bomb's blast, for one), and linking it to slot 0 (the player)
   * clears it. Every writer of a link goes through here. (The count itself is a yes or no here: play
   * cannot count to 256, see docs/evidence/removed-actor-routines.md.)
   */
  override takePartner(other: Slot): void {
    super.takePartner(other);
    this.hadEncounter = other.index >= 1;
  }

  /**
   * Whether he has met the player. The spawn links him to the player before anything reads it, so it
   * belongs to the actor, which lives as long as the occupant of the slot.
   */
  private hadEncounter = false;

  /** Forgets the encounter and says whether there had been one near the player. */
  forgetEncounter(): boolean {
    const hadEncounter = this.hadEncounter;

    this.takePartner(this.game.slots.player);

    return hadEncounter;
  }

  private hasTimeoutEvent(): boolean {
    return this.state.timeout.passed;
  }

  /**
   * Whether he turns to the player: at once when his time is up or he stands in the middle of the
   * screen; otherwise only when the player is close, and then he remembers it.
   */
  playerEncounterTriggered(): boolean {
    if (this.hasTimeoutEvent()) {
      return true;
    }

    const x = this.state.seen.projectedX;

    if (x >= CENTER_BAND_START_X && x < CENTER_BAND_END_X) {
      return true;
    }

    const near = this.horizontalPlayerDistance() < NEAR_RANGE;

    if (near) {
      this.hadEncounter = true;
    }

    return near;
  }

  /** He starts over on the right, unless the player is on the left. */
  private clearLinkAndPlaceOnRight(): void {
    this.takePartner(this.game.slots.player);

    if (this.game.slots.player.seen.projectedX >= CENTER_SIDE_X) {
      this.state.x = RIGHT_ENTRY_X;
    }
  }
}

/** He enters this far nearer the street than the usual entry from the right. */
const ENTRY_NEARER_UNITS = 40;

/** The ticket scalper, and the one nobody sees, who drops a bomb or a heart all the same. */
export const scalper = enemy({
  name: ActorKind.Scalper,
  size: ActorSize.Ordinary,
  poses: sheet,
  enters: {
    right: {
      health: 10,
      entry: enterFacingLeftAt(ENTER_FROM_RIGHT_X - ENTRY_NEARER_UNITS),
      timeoutFrames: 128,
    },
  },
  companions: [
    companion({
      name: ActorKind.InvisibleScalper,
      size: ActorSize.Ordinary,
      poses: invisibleSheet,
      health: 3,
      entry: ENTER_FROM_LEFT,
      actor: () => ScalperActor,
    }),
  ],
  actor: () => ScalperActor,
});
