import { moves } from './moves.js';
import { type ActionSelection, Impact, SpawnBehavior } from '../action.js';
import { Facing } from '../../entities/motion-rules.js';
import type { Entity } from '../../entities/pool.js';
import { Actor, type ActorSequence, type Starts } from '../actor.js';
import { Interruption } from '../../entities/pool.js';

/** The scalper's carrier counts as in the center from this projected x up to (not including) the end. */
const CENTER_BAND_START_X = 80;
const CENTER_BAND_END_X = 242;
/** The player is left of the center when its projected x is below this. */
const CENTER_SIDE_X = 158;
/** Where the scalper's carrier re-enters on the right. */
const CARRIER_RIGHT_ENTRY_X = 479;

/** What decides this enemy's choices; odds are percent: `chance(45)` is true in 45 rolls of a hundred. */
export const choices = {
  /** The player is near within this many world units. */
  nearRange: 60,
  playerEncounter: {
    /** He skips the bomb attempt; the bomb and the heart are never both offered. */
    skipBombPercent: 25,
  },
} as const;

/** Shared behavior for this actor family. */
export abstract class ScalperBaseActor extends Actor {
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
      yield this.presentFrame(moves.patrol.pause);
      yield this.presentFrame(moves.patrol.lookAround);

      do {
        yield* this.walk();
      } while (this.carriedCountLeft(moves.patrol.walks));
    }
  }

  protected *patrol(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    this.clearLinkAndConditionallyPlaceEntityOnRight();
    this.face('partner');
    this.watchForPlayer();

    do {
      yield* this.walk();
    } while (this.carriedCountLeft(moves.patrol.walks));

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
    const move = moves.playerEncounter;

    if (!this.hasTimeoutEvent()) {
      if (this.forgetEncounter()) {
        do {
          this.face('partner');
          this.face('reverse');
          yield* this.run();
        } while (this.carriedCountLeft(move.runs));

        this.watchForPlayer();
        this.face('partner');
        yield* this.pauseAndPatrol();

        return;
      }

      yield this.presentFrame(move.openCoat);

      // Preserve both attempts and the allocation gate: it makes the bomb/life drops exclusive.
      if (!this.chance(choices.playerEncounter.skipBombPercent) && !this.launch(move.bomb)) {
        yield this.presentFrame(move.emptyHanded);
        yield* this.leaveScene();

        return;
      }

      this.launch(move.heart);
      yield this.presentFrame(move.offered);
    }

    yield* this.leaveScene();
  }

  protected *exit(): ActorSequence {
    yield this.remove();
  }

  protected *walk(): ActorSequence {
    yield* this.presentFrames(moves.walk.stride);
  }

  protected *run(): ActorSequence {
    yield* this.presentFrames(moves.run.stride);
  }

  /**
   * RULE (the original's aliasing, pinned by tests/scalper-link.test.mjs): the link
   * and a scalper's encounter count are one byte there, so linking a scalper to a slot above 0 leaves
   * it as having had an encounter (a bomb's blast, for one), and linking it to slot 0 (the player)
   * clears it. Every writer of a link goes through here. (The count itself is a yes or no here: play
   * cannot count to 256, see docs/evidence/removed-actor-routines.md.)
   */
  override takePartner(other: Entity): void {
    super.takePartner(other);
    this.hadEncounter = other.slot >= 1;
  }

  /**
   * Whether the scalper has had an encounter. Only a scalper has one, and the spawn links it to the
   * player before anything reads it, so it belongs to the actor, which lives as long as the occupant.
   */
  private hadEncounter = false;

  /** Forgets the encounter and says whether there had been one near the player. */
  forgetEncounter(): boolean {
    const hadEncounter = this.hadEncounter;

    this.takePartner(this.game.entities.player);

    return hadEncounter;
  }

  private hasTimeoutEvent(): boolean {
    return this.state.timeout.passed;
  }

  /**
   * Whether the scalper's encounter reaction should fire. It fires at once while a timeout event is
   * pending or the scalper stands in the center band; otherwise only when the player is close, and
   * then it also notes the encounter.
   */
  playerEncounterTriggered(): boolean {
    if (this.hasTimeoutEvent()) {
      return true;
    }

    const x = this.state.seen.projectedX;

    if (x >= CENTER_BAND_START_X && x < CENTER_BAND_END_X) {
      return true;
    }

    const near = this.horizontalPlayerDistance() < choices.nearRange;

    if (near) {
      this.hadEncounter = true;
    }

    return near;
  }

  private clearLinkAndConditionallyPlaceEntityOnRight(): boolean {
    this.takePartner(this.game.entities.player);
    const leftOfCenter = this.game.entities.player.seen.projectedX < CENTER_SIDE_X;

    if (!leftOfCenter) {
      this.state.x = CARRIER_RIGHT_ENTRY_X;
    }

    return leftOfCenter;
  }
}

/** The visible ticket scalper; the carrier behavior is shared in ScalperBaseActor. */
export class ScalperActor extends ScalperBaseActor {}

/** The scalper carrier with no visible picture, which still drops a bomb or heart. */
export class InvisibleScalperActor extends ScalperBaseActor {}
