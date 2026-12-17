import { ActorKind } from './kinds.js';
import { ActorSize } from '../playfield/actor-size.js';
import { Interruption } from '../playfield/slots.js';
import { type ActionSelection, ActorSignal, Impact, SpawnBehavior } from './action.js';
import type { ActorSequence, Starts } from './actor.js';
import { CombatantActor } from './combatant.js';
import { enemy } from './enemy.js';
import { hit, InteractionId } from './interactions.js';
import { Band, body, Span } from './shared/bodies.js';
import { step } from './shared/frames.js';
import { poseSheet } from './shared/pose-sheet.js';

const sheet = poseSheet(
  'fatty',
  {
    WalkWide: { bearing: 2 },
    WalkUpright: { bearing: 6 },
    WalkForward: { bearing: 2 },
    WalkBent: { bearing: 6 },
    StrikeReady: {},
    Grounded: { hurt: body(Span.broad, Band.low) },
    BellyStrike: {},
  },
  {
    stance: 'WalkWide',
    walkSecond: 'WalkUpright',
    walkThird: 'WalkForward',
    recoil: 'StrikeReady',
    grounded: 'Grounded',
    reel: 'BellyStrike',
  },
  { common: { anchor: 48, hurt: body(Span.broad, Band.standing) } },
);
const { poses } = sheet;

const BUMPS = 3;

/** Walks at the player, charges and bumps with the belly, then backs away. Nobody can lift a fatty. */
class FattyActor extends CombatantActor {
  override readonly tooHeavyToLift = true;

  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.approach(),
  };

  override signalResponse(signal: ActorSignal): ActionSelection | undefined {
    switch (signal) {
      case ActorSignal.ThrowRelease:
        return this.select(this.retreat.bind(this), 'signal:ThrowRelease');
      default:
        return super.signalResponse(signal);
    }
  }

  protected *approach(): ActorSequence {
    this.face('partner');
    this.react('interruptible', () => this.isPlayerWithinStageReach(), {
      create: () => this.bump(),
    });

    for (;;) {
      yield* this.walk();
    }
  }

  protected *walk(): ActorSequence {
    yield this.presentFrame(step(poses.WalkWide, { hold: 2, ground: true, speed: 4.5 }));
    yield this.presentFrame(step(poses.WalkUpright, { hold: 2 }));
    yield this.presentFrame(step(poses.WalkForward, { hold: 2 }));
    yield this.presentFrame(step(poses.WalkBent, { hold: 2 }));
  }

  protected *bump(): ActorSequence {
    yield this.presentFrame(step(poses.StrikeReady, { hold: 4, speed: 6 }));
    this.setInterruption(Interruption.ByHitsOnly);

    const bumps = this.countedPasses(BUMPS);

    do {
      yield this.presentFrame(step(poses.BellyStrike));
      this.strike({ definition: InteractionId.Belly, contactAhead: null });
    } while (bumps.another());

    this.setInterruption(Interruption.ByAnything);
    this.face('partner');
    this.face('reverse');
    yield* this.walk();
    yield* this.walk();
    yield this.refresh();
  }

  protected *retreat(): ActorSequence {
    this.setInterruption(Interruption.ByHitsOnly);
    this.face('partner');
    this.face('reverse');
    yield* this.walk();
    this.setInterruption(Interruption.ByAnything);
    yield this.refresh();
  }
}

/** The fatty walks in from the right edge and bumps with its belly. */
export const fatty = enemy({
  name: ActorKind.Fatty,
  size: ActorSize.Ordinary,
  poses: sheet,
  enters: { right: { health: 5 } },
  hits: { [InteractionId.Belly]: hit(Impact.Linked, { height: 40, near: 24, far: 50 }) },
  actor: () => FattyActor,
});
