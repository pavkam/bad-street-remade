import { GameParameters } from '../../parameters.js';
import { moves } from './moves.js';
import { type ActionSelection, Impact, Interruption, SpawnBehavior } from '../action.js';
import { Facing } from '../../entities/motion-rules.js';
import type { Entity } from '../../entities/pool.js';
import { Actor, type ActorSequence } from '../actor.js';
import {
  CARRIER_RIGHT_ENTRY_X,
  CENTER_BAND_END_X,
  CENTER_BAND_START_X,
  CENTER_SIDE_X,
} from '../../world/playfield.js';

/** World units within which the player is close enough to count as near. */
const CLOSE_PLAYER_DISTANCE = 60;

/** Shared behavior for this actor family. */
export abstract class ScalperBaseActor extends Actor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.patrol.bind(this), 'spawn:default');
      case SpawnBehavior.Patrol:
        return this.select(this.patrol.bind(this), 'spawn:Patrol');
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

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

  override timeoutResponse(): ActionSelection {
    return this.select(this.patrol.bind(this), 'timeout', {
      facingOnRefresh: Facing.Left,
    });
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
      } while (this.sharedCountLeft(moves.patrol.walks));
    }
  }

  protected *patrol(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    this.clearLinkAndConditionallyPlaceEntityOnRight();
    this.face('linked');
    this.watchForPlayer();

    do {
      yield* this.walk();
    } while (this.sharedCountLeft(moves.patrol.walks));

    yield* this.pauseAndPatrol();
  }

  protected *leaveScene(): ActorSequence {
    this.leaveAtScreenEdge(() => this.exit());

    for (;;) {
      this.face('linked');
      this.face('reverse');
      yield* this.run();
    }
  }

  protected *playerEncounter(): ActorSequence {
    const move = moves.playerEncounter;

    if (!this.hasTimeoutEvent()) {
      if (this.clearLinkCount()) {
        do {
          this.face('linked');
          this.face('reverse');
          yield* this.run();
        } while (this.sharedCountLeft(move.runs));

        this.watchForPlayer();
        this.face('linked');
        yield* this.pauseAndPatrol();

        return;
      }

      yield this.presentFrame(move.openCoat);

      // Preserve both attempts and the allocation gate: it makes the bomb/life drops exclusive.
      if (
        !this.chance(GameParameters.enemies.scalper.playerEncounter.skipBombPercent) &&
        !this.launch(move.bomb)
      ) {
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
   * RULE (the original's aliasing, pinned by tests/scalper-link.test.mjs, traced on #526): the link
   * and a scalper's encounter count are one byte there, so linking a scalper to a slot above 0 leaves
   * it as having had an encounter (a bomb's blast, for one), and linking it to slot 0 (the player)
   * clears it. Every writer of a link goes through here. (The count itself is a yes or no here: play
   * cannot count to 256, see docs/removed-actor-routines.md.)
   */
  override linkedTo(other: Entity): void {
    super.linkedTo(other);
    this.state.hadEncounter = other.slot >= 1;
  }

  /** Whether the scalper has had an encounter: every scalper knows from its spawn on. */
  private get hadEncounter(): boolean {
    const { hadEncounter } = this.state;

    if (hadEncounter === undefined) {
      throw new Error('A scalper knows from its spawn whether it has had an encounter');
    }

    return hadEncounter;
  }

  /** Forgets the encounter and says whether there had been one near the player. */
  clearLinkCount(): boolean {
    const hadEncounter = this.hadEncounter;

    this.linkedTo(this.game.entities.player);

    return hadEncounter;
  }

  hasTimeoutEvent(): boolean {
    return this.state.timedOut;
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

    const near = this.horizontalPlayerDistance() < CLOSE_PLAYER_DISTANCE;

    if (near) {
      this.state.hadEncounter = true;
    }

    return near;
  }

  clearLinkAndConditionallyPlaceEntityOnRight(): boolean {
    this.linkedTo(this.game.entities.player);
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
