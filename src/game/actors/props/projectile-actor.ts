import type { ActionSelection } from '../action.js';
import type { ActorFrame, ActorInteraction, ActorSequence } from '../actor.js';
import { EffectActor } from '../effect.js';
import type { SoundCueId } from '../../audio/sound-cues.js';
import { Interruption } from '../../playfield/slots.js';

/** What a straight projectile does: its picture and speed each update, what it hits and the sounds it makes. */
interface ProjectileMove {
  readonly flight: ActorFrame;
  readonly hit: ActorInteraction;
  readonly hitCue: SoundCueId;
  readonly expireCue: SoundCueId;
}

/**
 * A thing thrown straight ahead: it cannot be hit on its way, flies one step an update until its hit
 * lands (and sounds the hit cue) or it leaves the screen (and sounds the expiry cue), then goes. The
 * granny's purse and the invisible projectile are this; so is any projectile a family brings.
 */
export abstract class ProjectileActor extends EffectActor {
  /** What a plain throw does when it appears: fly until it hits. It has no other start. */
  protected flyFromStart(move: ProjectileMove): ActionSelection {
    return this.select(() => this.flyUnbroken(move), 'spawn:default');
  }

  private *flyUnbroken(move: ProjectileMove): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    yield* this.flyUntilHit(move);
  }

  protected *flyUntilHit(move: ProjectileMove): ActorSequence {
    this.leaveAtScreenEdge(() => this.expire(move));

    do {
      yield this.presentFrame(move.flight);
    } while (!this.strike(move.hit));

    this.sound(move.hitCue);
    yield this.remove();
  }

  private *expire(move: ProjectileMove): ActorSequence {
    this.sound(move.expireCue);
    yield this.remove();
  }
}
