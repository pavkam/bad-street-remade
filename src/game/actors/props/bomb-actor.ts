import { moves } from './bomb-moves.js';
import { type ActionSelection, ActorSignal, Impact, Interruption } from '../action.js';
import type { ActorSequence } from '../actor.js';
import { EffectActor } from '../effect.js';
import { requiredAt } from '../../encoding.js';

/**
 * The scalper's bomb. It fuses and explodes where it lands, and when the player's grab reaches it
 * while it fuses it bounces away for points. Nothing lowers its health (docs/removed-actor-routines.md),
 * so it has no death or timeout of its own, and a bomb never receives a signal (it only sends one).
 */
export class BombActor extends EffectActor {
  /** A bomb is only ever launched to fuse (the scalper's `SpawnBehavior.Bomb`), so it has one start. */
  override initialBehavior(): ActionSelection {
    return this.select(this.bombFuse.bind(this), 'spawn:Bomb');
  }

  override impactResponse(impact: Impact): ActionSelection | undefined {
    switch (impact) {
      case Impact.Knockback:
        return this.select(this.bonusBounce.bind(this), 'impact:Knockback', {
          interruption: Interruption.ByNothing,
        });
      default:
        return super.impactResponse(impact);
    }
  }

  protected *bombFuse(): ActorSequence {
    const move = moves.bombFuse;

    this.setInterruption(Interruption.ByAnything);
    this.game.renderer.drawPropWithSingleLines();
    this.leaveAtScreenEdge(() => this.removeParticle());
    yield this.presentFrame(move.drop);

    const sputters = this.countedPasses(move.sputters);

    do {
      yield* this.presentFrames(move.sputter);
    } while (sputters.another());

    this.setPlayerAttackerHeading();
    this.game.renderer.response.requestShake();
    this.sound(move.blastCue);
    this.broadcast(ActorSignal.Blast);

    yield* this.presentFrames(move.blast);

    yield this.remove();
  }

  protected *bonusBounce(): ActorSequence {
    const move = moves.bonusBounce;

    this.copyPlayerMotionDirection();
    this.award(move.scoreAward);
    this.leaveAtScreenEdge(() => this.removeParticle());

    for (;;) {
      yield* this.presentFrames(move.bounce);
    }
  }

  copyPlayerMotionDirection(): void {
    this.state.direction = requiredAt(
      this.game.entities.items,
      this.game.entities.playerEntitySlot,
    ).direction;
  }
}
