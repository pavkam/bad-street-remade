import { Facing } from '../facing.js';
import { type ActionSelection, NO_ORDER, sameIdentity, SpawnBehavior } from '../action.js';
import { ActorSignal } from '../../combat/signal.js';
import { Impact } from '../../combat/impact.js';
import type { ActorSequence } from '../actor.js';
import { Character } from '../character.js';
import { type ActionClass, Crouch, Idle } from './actions/index.js';
import {
  Death,
  HeavyKnockdown,
  KnockedDown,
  SlidingKnockdown,
  SpinningHit,
} from './reactions/index.js';
import type { PlayerOrder } from './index.js';
import { unit } from '../declaration.js';
import { enterFacingRightAt } from '../../streets/entry.js';
import { hit, InteractionId } from '../../combat/hits.js';
import { ActorKind } from '../kinds.js';
import { GameParameters } from '../../parameters.js';
import { ActorSize } from '../actor-size.js';
import { PLAYER_START_X } from '../../streets/landmarks.js';
import { sheet } from './poses.js';

/** How he starts, and stands while nobody asks for anything. */
const STAND: PlayerOrder = { action: Idle, identity: NO_ORDER };

/**
 * The player's unit. The game tells it what to do (`PlayerOrders`) and it carries the order out; it knows
 * neither the buttons nor the street. What it answers by itself is what happens to it: a blow, a
 * signal, its death, its time running out.
 */
export class PlayerActor extends Character {
  /**
   * How much momentum the player's jumps have built, 0 to 255. The player is the only actor that
   * reads it and there is one at a time; the stage start clears it with the actors, and the
   * scheduler lets it decay every update while the player is in play.
   */
  jumpMomentum = 0;

  /** Lets the momentum decay by one update's worth (never below 0). */
  loseJumpMomentum(decay: number): void {
    this.jumpMomentum = Math.max(0, this.jumpMomentum - decay);
  }

  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.obey(STAND);
      default:
        return this.unknownStart(mode);
    }
  }

  /** The order now; with none to give, the last one goes on. */
  override readSelection(): ActionSelection {
    const order = this.game.orders.current(this.state.facing);

    return order === undefined
      ? (this.control.lastSelection ?? this.defaultSelection)
      : this.obey(order);
  }

  /** Whether the player is still asked for the action that is running. */
  commandUnchanged(): boolean {
    return sameIdentity(this.readSelection().identity, this.control.lastSelection?.identity);
  }

  override impactResponse(impact: Impact): ActionSelection | undefined {
    switch (impact) {
      case Impact.Knockdown:
        return this.struckBy(SlidingKnockdown, 'impact:Knockdown');
      case Impact.Linked:
        return this.struckBy(HeavyKnockdown, 'impact:Linked');
      case Impact.Lift:
        return this.struckBy(SpinningHit, 'impact:Lift');
      case Impact.Combination:
        return this.struckBy(KnockedDown, 'impact:Combination');
      // The blows only he deals: nothing that fights him strikes with one.
      case Impact.Airborne:
      case Impact.Light:
      case Impact.Stagger:
      case Impact.Knockback:
      case Impact.Forward:
      case Impact.Upper:
      case Impact.HeldStrike:
      case Impact.Low:
      case Impact.Transform:
        return undefined;
    }
  }

  override signalResponse(signal: ActorSignal): ActionSelection | undefined {
    switch (signal) {
      case ActorSignal.Jump:
        return this.select(this.bound(Crouch), 'signal:Jump', { facingOnRefresh: Facing.Right });
      case ActorSignal.Blast:
        return this.select(this.bound(HeavyKnockdown), 'signal:Blast', {
          facingOnRefresh: Facing.Right,
        });
      case ActorSignal.ThrowRelease:
        return undefined;
    }
  }

  protected override *whenDead(): ActorSequence {
    yield* new Death(this).perform();
  }

  protected override *whenTimedOut(): ActorSequence {
    yield* new SlidingKnockdown(this).perform();
  }

  private obey({ action, identity, ...policy }: PlayerOrder): ActionSelection {
    return this.select(this.bound(action), identity, policy);
  }

  /** A reaction to a blow: the player is turned left when it ends. */
  private struckBy(reaction: ActionClass, identity: string): ActionSelection {
    return this.select(this.bound(reaction), identity, { facingOnRefresh: Facing.Left });
  }

  private bound(ChosenAction: ActionClass): () => ActorSequence {
    return () => new ChosenAction(this).perform();
  }
}

/** The player: the one unit a game starts where it puts it. */
export const player = unit({
  name: ActorKind.Player,
  attributes: { size: ActorSize.Player, health: GameParameters.player.maxHealth },
  poses: sheet,
  enters: {
    start: { entry: enterFacingRightAt(PLAYER_START_X) },
  },
  hits: {
    [InteractionId.Knockdown]: hit(Impact.Knockdown, { height: 56, near: 48, far: 88 }),
    [InteractionId.Linked]: hit(Impact.Linked, { height: 62, near: 50, far: 90 }),
    [InteractionId.Airborne]: hit(Impact.Airborne, { height: 62, near: 50, far: 90 }),
    [InteractionId.Lift]: hit(Impact.Lift, { height: 62, near: 50, far: 90 }),
    [InteractionId.Combination]: hit(Impact.Combination, { height: 62, near: 50, far: 90 }),
    [InteractionId.Light]: hit(Impact.Light, { height: 70, near: 30, far: 100 }),
    [InteractionId.Stagger]: hit(Impact.Stagger, { height: 56, near: 48, far: 88 }),
    [InteractionId.Knockback]: hit(Impact.Knockback, { height: 26, near: 30, far: 80 }),
    [InteractionId.Forward]: hit(Impact.Forward, { height: 56, near: 46, far: 86 }),
    [InteractionId.Upper]: hit(Impact.Upper, { height: 48, near: 46, far: 86 }),
    [InteractionId.HeldStrike]: hit(Impact.HeldStrike, { height: 62, near: 50, far: 90 }),
    [InteractionId.Low]: hit(Impact.Low, { height: 54, near: 32, far: 60 }),
    [InteractionId.Transform]: hit(Impact.Transform, { height: 62, near: 50, far: 90 }),
  },
  actor: () => PlayerActor,
});
