import { ActorSize } from '../playfield/actor-size.js';
import { Interruption } from '../playfield/slots.js';
import { SoundCueId } from '../audio/sound-cues.js';
import { type ActionSelection, Impact } from './action.js';
import type { ActorFrame, ActorInteraction, ActorSequence } from './actor.js';
import { EffectActor } from './effect.js';
import { enemy } from './enemy.js';
import { ENTER_AT_OWNER } from './entry.js';
import { hit, InteractionId } from './interactions.js';
import { ActorKind } from './kinds.js';
import { step } from './shared/frames.js';
import { poseSheet } from './shared/pose-sheet.js';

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

/** How the granny's purse and the invisible projectile fly; each shows its own `thrownFirst` pose. */
export const STRAIGHT_THROW: ProjectileMove = {
  flight: step('thrownFirst', { speed: 18 }),
  hit: { definition: InteractionId.ThrownObjectHit, contactAhead: null },
  hitCue: SoundCueId.Silence,
  expireCue: SoundCueId.Silence,
};

const invisibleSheet = poseSheet(
  'invisible-projectile',
  {
    Hidden: {
      anchor: 24,
      hurt: { near: 6, far: 42, floor: 6, ceiling: 36 },
      picture: null,
    },
    // The original reached these two pictures by the scalper's pose numbers (verified by the pins).
    ScalperUpright: {
      anchor: 48,
      hurt: { near: 14, far: 32, floor: 76, ceiling: 116 },
      bearing: 4,
      picture: 'scalper/walk-upright',
    },
    ScalperWide: {
      anchor: 48,
      hurt: { near: 8, far: 26, floor: 74, ceiling: 122 },
      picture: 'scalper/walk-wide',
    },
  },
  { thrownFirst: 'Hidden' },
);

/** The projectile with no visible picture. Nothing in the shipped game throws it; it flies like the purse. */
class InvisibleProjectileActor extends ProjectileActor {
  override initialBehavior(): ActionSelection {
    return this.flyFromStart(STRAIGHT_THROW);
  }
}

/** The projectile nobody sees, and the hit of whatever flies straight. */
export const invisibleProjectile = enemy({
  name: ActorKind.InvisibleProjectile,
  size: ActorSize.Prop,
  poses: invisibleSheet,
  enters: { start: { health: 3, entry: ENTER_AT_OWNER } },
  hits: {
    [InteractionId.ThrownObjectHit]: hit(Impact.Combination, {
      height: 32,
      near: 10,
      far: 40,
      damage: 2,
    }),
  },
  actor: () => InvisibleProjectileActor,
});
