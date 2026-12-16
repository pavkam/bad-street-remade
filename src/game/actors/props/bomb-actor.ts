import { type ActionSelection, ActorSignal, Impact } from '../action.js';
import type { ActorSequence } from '../actor.js';
import { EffectActor } from '../effect.js';
import { SoundCueId } from '../../audio/sound-cues.js';
import { hop, motionOptions, step } from '../shared/frames.js';
import { Interruption } from '../../entities/pool.js';

/** A bomb's own sheet has two fuse drawings and the blast. */
const BombImage = { First: 'thrownFirst', Second: 'thrownSecond', Blast: 'fuseBlast' } as const;

/** A bounce climbs by these heights, one per update, hangs two updates and drops back the same way. */
// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- the original's heights, one per update
const BOUNCE_ARC = hop([16, 9, 4, 2, 1], 2);

/** The moves of a bomb: it fuses and explodes where it falls, or bounces away when the player grabs it. */
export const moves = {
  bombFuse: {
    drop: step(BombImage.First, { shift: -21 }),
    /** The fuse sputters between two drawings while the bomb waits. */
    sputter: [step(BombImage.First, { stop: true }), step(BombImage.Second)],
    sputters: 27,
    blastCue: SoundCueId.FuseImpact,
    blast: [
      step(BombImage.First),
      step(BombImage.Blast, { shift: -5 }),
      step(BombImage.First, { shift: 5 }),
      step(BombImage.Blast, { hold: 2, shift: -5 }),
    ],
  },
  bonusBounce: {
    scoreAward: 500,
    bounce: BOUNCE_ARC.map((shift, index) =>
      step(index % 2 === 0 ? BombImage.First : BombImage.Second, {
        shift,
        ...motionOptions(index === 0 ? { speed: 9.0 } : 'preserve'),
      }),
    ),
  },
} as const;

/**
 * The scalper's bomb. It fuses and explodes where it lands, and when the player's grab reaches it
 * while it fuses it bounces away for points. Nothing lowers its health (docs/evidence/removed-actor-routines.md),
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
        return this.select(this.bonusBounce.bind(this), 'impact:Knockback');
      default:
        return super.impactResponse(impact);
    }
  }

  protected *bombFuse(): ActorSequence {
    const move = moves.bombFuse;

    this.setInterruption(Interruption.ByAnything);
    this.state.doubledLines = false;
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
    this.setInterruption(Interruption.ByNothing);
    const move = moves.bonusBounce;

    this.copyPlayerMotionDirection();
    this.award(move.scoreAward);
    this.leaveAtScreenEdge(() => this.removeParticle());

    for (;;) {
      yield* this.presentFrames(move.bounce);
    }
  }

  private copyPlayerMotionDirection(): void {
    // The bomb takes the player's heading without turning; a `face` mode for it would add a step to the
    // yield traces the replays pin, so this stays the one write of the heading outside the base.
    // eslint-disable-next-line no-restricted-syntax
    this.state.direction = this.game.entities.player.direction;
  }
}
