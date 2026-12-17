import { ButtonSet } from '../controls.js';
import { Facing } from '../facing.js';
import { type ActionIdentity, type ActionSelection, sameIdentity, SpawnBehavior } from '../action.js';
import { ActorSignal } from '../../combat/signal.js';
import { Impact } from '../../combat/impact.js';
import { Actor, type ActorSequence } from '../actor.js';
import { combinationStrike, extendedStrike, forwardStrike, forwardThrow, heldLinkedStrike, jumpKick, liftStrike, raisedStrike, repeatedStrike, risingStrike, turningStrike } from './attacks.js';
import { heldCrouch, idle, runningJump, standingJump, walkWhileHeld } from './movement.js';
import {
  deathAnimation,
  heavyKnockdown,
  impactReaction,
  slidingKnockdown,
  spinningHitReaction,
} from './reactions.js';
import { enemy } from '../declaration.js';
import { enterFacingRightAt } from '../entry.js';
import { hit, InteractionId } from '../../combat/hits.js';
import { ActorKind } from '../kinds.js';
import { GameParameters } from '../../parameters.js';
import { ActorSize } from '../actor-size.js';
import { PLAYER_START_X } from '../landmarks.js';
import type { StrikeFamily } from '../../streets/street.js';
import { sheet } from './poses.js';

/** A move of the player: the script of one action. */
type PlayerMove = (player: PlayerActor) => ActorSequence;

interface HeldDirections {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

/** The primary and the forward-plus-attack strike of each strike family. */
const FAMILY_STRIKES: Record<StrikeFamily, { primary: PlayerMove; secondary: PlayerMove }> = {
  combination: { primary: combinationStrike, secondary: forwardStrike },
  repeated: { primary: repeatedStrike, secondary: liftStrike },
  rising: { primary: risingStrike, secondary: turningStrike },
  heldLinked: { primary: heldLinkedStrike, secondary: extendedStrike },
  jumpKick: { primary: jumpKick, secondary: raisedStrike },
};

export class PlayerActor extends Actor {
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
        return this.inputSelection(ButtonSet.none);
      default:
        return this.unknownStart(mode);
    }
  }

  override impactResponse(impact: Impact): ActionSelection | undefined {
    switch (impact) {
      case Impact.Knockdown:
        return this.struckBy(slidingKnockdown, 'impact:Knockdown');
      case Impact.Linked:
        return this.struckBy(heavyKnockdown, 'impact:Linked');
      case Impact.Airborne:
        return undefined;
      case Impact.Lift:
        return this.struckBy(spinningHitReaction, 'impact:Lift');
      case Impact.Combination:
        return this.struckBy(impactReaction, 'impact:Combination');
      case Impact.Light:
        return this.inputSelection(ButtonSet.of('attack'));
      case Impact.Stagger:
        return this.inputSelection(ButtonSet.of('attack', 'up'));
      case Impact.Knockback:
        return this.inputSelection(ButtonSet.of('attack', 'down'));
      case Impact.Forward:
        return this.inputSelection(ButtonSet.of('attack', 'up', 'down'));
      case Impact.Upper:
        return this.inputSelection(ButtonSet.of('attack', 'left'));
      case Impact.HeldStrike:
        return this.inputSelection(ButtonSet.of('attack', 'up', 'left'));
      case Impact.Low:
        return this.inputSelection(ButtonSet.of('attack', 'down', 'left'));
      case Impact.Transform:
        return this.inputSelection(ButtonSet.of('attack', 'right'));
    }
  }

  override signalResponse(signal: ActorSignal): ActionSelection | undefined {
    switch (signal) {
      case ActorSignal.Jump:
        return this.select(this.bound(heldCrouch), 'signal:Jump', {
          facingOnRefresh: Facing.Right,
        });
      case ActorSignal.Blast:
        return this.select(this.bound(heavyKnockdown), 'signal:Blast', {
          facingOnRefresh: Facing.Right,
        });
      case ActorSignal.ThrowRelease:
        return undefined;
    }
  }

  protected override *whenDead(): ActorSequence {
    yield* deathAnimation(this);
  }

  protected override *whenTimedOut(): ActorSequence {
    yield* slidingKnockdown(this);
  }

  /** A reaction to a blow: the player is turned left when the move ends. */
  private struckBy(move: PlayerMove, identity: string): ActionSelection {
    return this.select(this.bound(move), identity, { facingOnRefresh: Facing.Left });
  }

  private bound(move: PlayerMove): () => ActorSequence {
    return () => move(this);
  }

  private attackMoveset(): {
    primary: () => ActorSequence;
    secondary: () => ActorSequence;
    sweep: boolean;
    risingKick: boolean;
  } {
    const { family, sweep } = this.game.play.street.strikes;
    const pair = FAMILY_STRIKES[family];

    return {
      primary: this.bound(pair.primary),
      secondary: this.bound(pair.secondary),
      sweep,
      // The rising kick (attack with up and right) belongs to the jump kick family alone.
      risingKick: family === 'jumpKick',
    };
  }

  /** Held buttons that mean no move: the player lands and takes the next input. */
  private noMove(identity: ActionIdentity): ActionSelection {
    return this.select(this.restoreAssetAndRefresh.bind(this), identity);
  }

  private inputSelection(buttons: ButtonSet): ActionSelection {
    const identity = { kind: 'input', buttons } as const;
    const move = (method: () => ActorSequence): ActionSelection =>
      this.select(method, identity, {
        allowsLinkedFollowup: !buttons.onlyDown,
      });
    const directions = {
      up: buttons.up,
      down: buttons.down,
      left: buttons.left,
      right: buttons.right,
    };

    if (buttons.attack) {
      return this.attackSelection(directions, identity, move);
    }

    return move(this.movementChoice(directions));
  }

  /** What the attack button does with the held directions on this stage. */
  private attackSelection(
    { up, down, left, right }: HeldDirections,
    identity: ActionIdentity,
    move: (method: () => ActorSequence) => ActionSelection,
  ): ActionSelection {
    const moveset = this.attackMoveset();
    const stand = this.bound(idle);

    if ((up && down) || (left && right)) {
      return this.noMove(identity);
    }

    if (down) {
      return move(this.bound(forwardThrow));
    }

    if (up) {
      if (left) {
        return move(stand);
      }

      if (right) {
        return move(moveset.risingKick ? this.bound(jumpKick) : stand);
      }

      return move(moveset.primary);
    }

    if (left) {
      return move(moveset.sweep ? this.bound(sweep) : stand);
    }

    if (right) {
      return move(moveset.secondary);
    }

    return move(stand);
  }

  /** What the held directions alone do. */
  private movementChoice({ up, down, left, right }: HeldDirections): () => ActorSequence {
    if (left && right) {
      return this.bound(heavyKnockdown);
    }

    if (up && down) {
      return left ? this.bound(slidingKnockdown) : this.bound(deathAnimation);
    }

    if (down) {
      return this.bound(heldCrouch);
    }

    if (up) {
      return left || right ? this.bound(runningJump) : this.bound(standingJump);
    }

    return left || right ? this.bound(walkWhileHeld) : this.bound(idle);
  }

  /** Whether the player still asks for the action that is running. */
  commandUnchanged(): boolean {
    return sameIdentity(this.readSelection().identity, this.control.lastSelection?.identity);
  }

  override readSelection(): ActionSelection {
    const { controls } = this.game;
    let buttons = controls.readButtons();

    if (controls.heldByPlayer) {
      if (buttons.opposing) {
        return this.control.lastSelection ?? this.defaultSelection;
      }

      if (buttons.attack && this.state.facing !== Facing.Right && buttons.horizontal) {
        buttons = buttons.mirrored();
      }
    }

    return this.inputSelection(buttons);
  }
}

/** The player: the one actor a game starts where it puts it. */
export const player = enemy({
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
