import { SCALPER_MOVES } from '../../data/actor-animations/scalper.js';
import { toByte } from '../encoding.js';
import { ActionMode, type ActionSelection, Impact, SpawnBehavior } from './action.js';
import { Facing } from '../entities/motion-rules.js';
import type { ActorSequence } from './actor.js';
import { GameActor } from './game-actor.js';

/** Screen pixels from CENTER_BAND_START up to (not including) CENTER_BAND_END count as the center. */
const CENTER_BAND_START = 40;
const CENTER_BAND_END = 121;
/** Pixels within which the player is close enough to count as near. */
const CLOSE_PLAYER_DISTANCE = 30;
/** The player is left of center when its screen x is below this. */
const CENTER_SIDE_THRESHOLD = 79;
/** Where the carrier re-enters on the right (world units). */
const RIGHT_ENTRY_POSITION = 479;

/** Shared behavior for this actor family. */
export abstract class ScalperBaseActor extends GameActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.scalperPatrol.bind(this), 'spawn:default');
      case SpawnBehavior.Patrol:
        return this.select(this.scalperPatrol.bind(this), 'spawn:Patrol');
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  override impactResponse(impact: Impact): ActionSelection {
    switch (impact) {
      case Impact.Knockdown:
        return this.select(this.scalperPatrol.bind(this), 'impact:Knockdown', {
          facingOnRefresh: Facing.Left,
        });
      default:
        return super.impactResponse(impact);
    }
  }

  protected override timeoutResponse(): ActionSelection {
    return this.select(this.scalperPatrol.bind(this), 'timeout', {
      facingOnRefresh: Facing.Left,
    });
  }

  protected watchForPlayer(): void {
    this.react('always', () => this.playerEncounterTriggered(), {
      name: 'scalper-player-encounter',
      create: () => this.scalperPlayerEncounter(),
    });
  }

  protected *pauseAndPatrol(): ActorSequence {
    for (;;) {
      yield this.presentFrame(SCALPER_MOVES.scalperPatrol.pause);
      yield this.presentFrame(SCALPER_MOVES.scalperPatrol.lookAround);

      do {
        yield* this.scalperWalk();
      } while (this.repeat(SCALPER_MOVES.scalperPatrol.extraWalks));
    }
  }

  protected *scalperPatrol(): ActorSequence {
    this.state.actionMode = ActionMode.Locked;
    this.clearLinkAndConditionallyPlaceEntityOnRight();
    this.face('linked');
    this.watchForPlayer();

    do {
      yield* this.scalperWalk();
    } while (this.repeat(SCALPER_MOVES.scalperPatrol.extraWalks));

    yield* this.pauseAndPatrol();
  }

  protected *leaveScene(): ActorSequence {
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), {
      name: 'scalper-exit',
      create: () => this.scalperExit(),
    });

    for (;;) {
      this.face('linked');
      this.face('reverse');
      yield* this.scalperRun();
    }
  }

  protected *scalperPlayerEncounter(): ActorSequence {
    const move = SCALPER_MOVES.scalperPlayerEncounter;

    if (!this.hasTimeoutEvent()) {
      if (this.clearLinkCount()) {
        do {
          this.face('linked');
          this.face('reverse');
          yield* this.scalperRun();
        } while (this.repeat(move.extraRuns));

        this.watchForPlayer();
        this.face('linked');
        yield* this.pauseAndPatrol();

        return;
      }

      yield this.presentFrame(move.openCoat);

      // Preserve both attempts and the allocation gate: it makes the bomb/life drops exclusive.
      if (!this.randomAtLeast(move.skipBombThreshold) && !this.spawn(move.bomb)) {
        yield this.presentFrame(move.emptyHanded);
        yield* this.leaveScene();

        return;
      }

      this.spawn(move.heart);
      yield this.presentFrame(move.offered);
    }

    yield* this.leaveScene();
  }

  protected *scalperExit(): ActorSequence {
    yield this.remove();
  }

  protected *scalperWalk(): ActorSequence {
    for (const frame of SCALPER_MOVES.scalperWalk.stride) {
      yield this.presentFrame(frame);
    }
  }

  protected *scalperRun(): ActorSequence {
    for (const frame of SCALPER_MOVES.scalperRun.stride) {
      yield this.presentFrame(frame);
    }
  }

  /** Clears the link count and says whether it had counted at least one near-player encounter. */
  clearLinkCount(): boolean {
    const hadEncounter = this.state.linkedSlot >= 1;

    this.state.linkedSlot = 0;

    return hadEncounter;
  }

  hasTimeoutEvent(): boolean {
    return this.state.timeoutTrigger !== 0;
  }

  /**
   * Whether the scalper's encounter reaction should fire. It fires at once while a timeout event is
   * pending or the scalper stands in the center band; otherwise only when the player is close, and
   * then it also counts the encounter in the link count.
   */
  playerEncounterTriggered(): boolean {
    if (this.hasTimeoutEvent()) {
      return true;
    }

    const x = this.state.projectedX;

    if (x >= CENTER_BAND_START && x < CENTER_BAND_END) {
      return true;
    }

    const near = this.horizontalPlayerDistance() < CLOSE_PLAYER_DISTANCE;

    if (near) {
      this.state.linkedSlot = toByte(this.state.linkedSlot + 1);
    }

    return near;
  }

  clearLinkAndConditionallyPlaceEntityOnRight(): boolean {
    this.state.linkedSlot = 0;
    const leftOfCenter = this.game.entities.player.projectedX < CENTER_SIDE_THRESHOLD;

    if (!leftOfCenter) {
      this.state.x = RIGHT_ENTRY_POSITION;
    }

    return leftOfCenter;
  }
}

/** The visible ticket scalper; the carrier behavior is shared in ScalperBaseActor. */
export class ScalperActor extends ScalperBaseActor {}

/** The scalper carrier with no visible picture, which still drops a bomb or heart. */
export class InvisibleScalperActor extends ScalperBaseActor {}
