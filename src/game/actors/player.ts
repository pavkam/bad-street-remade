import { requiredAt } from '../encoding.js';
import { opposingDirectionsHeld } from '../input/controls.js';
import { ControlButton, Facing } from '../game-rules.js';
import type { ControlSource } from '../input/controls.js';
import {
  type ActionIdentity,
  type ActionSelection,
  ActorSignal,
  Impact,
  SpawnBehavior,
} from './action.js';
import type { ActorSequence } from './actor.js';
import { PlayerAttackMoves } from './player-attacks.js';
import { PlayerMovementMoves } from './player-movement.js';
import { PlayerReactionMoves } from './player-reactions.js';
import { CombatantActor } from './combatant.js';

/** The strikes a level pairs: its own primary attack and the one on forward plus attack. */
type StrikeFamily = 'combination' | 'repeated' | 'rising' | 'heldLinked' | 'jumpKick';

/**
 * The player's strikes by stage level. Levels 1 to 5 introduce one family each and let the player
 * sweep; levels 6 to 10 repeat the same families without the sweep. The intro stage has no strikes
 * of its own (its attacks only recover or react). The rising kick is a jump kick family's.
 */
type AttackMoveName = {
  [Name in keyof PlayerAttackMoves]: PlayerAttackMoves[Name] extends () => ActorSequence
    ? Name
    : never;
}[keyof PlayerAttackMoves];

type MovementMoveName = 'idle' | 'heldCrouch' | 'runningJump' | 'standingJump' | 'walkWhileHeld';

type ReactionMoveName = 'heavyKnockdown' | 'slidingKnockdown' | 'deathAnimation';

interface HeldDirections {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

/** The primary and the forward-plus-attack strike of each strike family. */
const FAMILY_STRIKES = {
  combination: { primary: 'combinationStrike', secondary: 'forwardStrike' },
  repeated: { primary: 'repeatedStrike', secondary: 'liftStrike' },
  rising: { primary: 'risingStrike', secondary: 'turningStrike' },
  heldLinked: { primary: 'heldLinkedStrike', secondary: 'extendedStrike' },
  jumpKick: { primary: 'jumpKick', secondary: 'raisedStrike' },
} as const satisfies Record<StrikeFamily, { primary: AttackMoveName; secondary: AttackMoveName }>;

const LEVEL_STRIKES: readonly ({ family: StrikeFamily; sweep: boolean } | null)[] = [
  null,
  { family: 'combination', sweep: true },
  { family: 'repeated', sweep: true },
  { family: 'rising', sweep: true },
  { family: 'heldLinked', sweep: true },
  { family: 'jumpKick', sweep: true },
  { family: 'combination', sweep: false },
  { family: 'repeated', sweep: false },
  { family: 'rising', sweep: false },
  { family: 'heldLinked', sweep: false },
  { family: 'jumpKick', sweep: false },
];

export class PlayerActor extends CombatantActor {
  readonly attackMoves = new PlayerAttackMoves(this);
  readonly movementMoves = new PlayerMovementMoves(this);
  readonly reactionMoves = new PlayerReactionMoves(this);

  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.inputSelection(0);
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  override impactResponse(impact: Impact): ActionSelection {
    switch (impact) {
      case Impact.Knockdown:
        return this.select(
          this.reactionMoves.slidingKnockdown.bind(this.reactionMoves),
          'impact:Knockdown',
          {
            facingOnRefresh: Facing.Left,
          },
        );
      case Impact.Linked:
        return this.select(
          this.reactionMoves.heavyKnockdown.bind(this.reactionMoves),
          'impact:Linked',
          {
            facingOnRefresh: Facing.Left,
          },
        );
      case Impact.Airborne:
        return this.unsupportedResponse('impact:Airborne', {
          facingOnRefresh: Facing.Left,
        });
      case Impact.Lift:
        return this.select(
          this.reactionMoves.spinningHitReaction.bind(this.reactionMoves),
          'impact:Lift',
          {
            facingOnRefresh: Facing.Left,
          },
        );
      case Impact.Combination:
        return this.select(
          this.reactionMoves.impactReaction.bind(this.reactionMoves),
          'impact:Combination',
          {
            facingOnRefresh: Facing.Left,
          },
        );
      case Impact.Light:
        return this.inputSelection(ControlButton.Attack);
      case Impact.Stagger:
        return this.inputSelection(ControlButton.Attack | ControlButton.Up);
      case Impact.Knockback:
        return this.inputSelection(ControlButton.Attack | ControlButton.Down);
      case Impact.Forward:
        return this.inputSelection(ControlButton.Attack | ControlButton.Up | ControlButton.Down);
      case Impact.Upper:
        return this.inputSelection(ControlButton.Attack | ControlButton.Left);
      case Impact.HeldStrike:
        return this.inputSelection(ControlButton.Attack | ControlButton.Up | ControlButton.Left);
      case Impact.Low:
        return this.inputSelection(ControlButton.Attack | ControlButton.Down | ControlButton.Left);
      case Impact.Guard:
        return this.inputSelection(
          ControlButton.Attack | ControlButton.Up | ControlButton.Down | ControlButton.Left,
        );
      case Impact.Transform:
        return this.inputSelection(ControlButton.Attack | ControlButton.Right);
    }
  }

  override signalResponse(signal: ActorSignal): ActionSelection {
    switch (signal) {
      case ActorSignal.Jump:
        return this.select(this.movementMoves.heldCrouch.bind(this.movementMoves), 'signal:Jump', {
          facingOnRefresh: Facing.Right,
        });
      case ActorSignal.Blast:
        return this.select(
          this.reactionMoves.heavyKnockdown.bind(this.reactionMoves),
          'signal:Blast',
          {
            facingOnRefresh: Facing.Right,
          },
        );
      case ActorSignal.ThrowRelease:
        return this.unsupportedResponse('signal:ThrowRelease');
    }
  }

  protected override deathResponse(): ActionSelection {
    return this.select(this.reactionMoves.deathAnimation.bind(this.reactionMoves), 'death');
  }

  protected override timeoutResponse(): ActionSelection {
    return this.select(this.reactionMoves.slidingKnockdown.bind(this.reactionMoves), 'timeout', {
      facingOnRefresh: Facing.Left,
    });
  }

  private attackMove(name: AttackMoveName): () => ActorSequence {
    return this.attackMoves[name].bind(this.attackMoves);
  }

  private movementMove(name: MovementMoveName): () => ActorSequence {
    return this.movementMoves[name].bind(this.movementMoves);
  }

  private reactionMove(name: ReactionMoveName): () => ActorSequence {
    return this.reactionMoves[name].bind(this.reactionMoves);
  }

  private attackMoveset(): {
    primary: () => ActorSequence;
    secondary: () => ActorSequence;
    sweep: boolean;
    risingKick: boolean;
  } {
    const level = LEVEL_STRIKES[this.stageVariant];

    if (level === undefined) {
      throw new Error('Player has no level moveset');
    }

    if (level === null) {
      return {
        primary: this.forwardHitReaction.bind(this),
        secondary: this.restoreAssetAndRefresh.bind(this),
        sweep: false,
        risingKick: false,
      };
    }

    const { family, sweep } = level;
    const strikes = FAMILY_STRIKES[family];

    return {
      primary: this.attackMove(strikes.primary),
      secondary: this.attackMove(strikes.secondary),
      sweep,
      risingKick: family === 'jumpKick',
    };
  }

  private inputSelection(buttons: number): ActionSelection {
    const identity = { kind: 'input', buttons } as const;
    const move = (method: () => ActorSequence): ActionSelection =>
      this.select(method, identity, {
        allowsLinkedFollowup: buttons !== ControlButton.Down,
      });
    const directions = {
      up: Boolean(buttons & ControlButton.Up),
      down: Boolean(buttons & ControlButton.Down),
      left: Boolean(buttons & ControlButton.Left),
      right: Boolean(buttons & ControlButton.Right),
    };

    if (buttons & ControlButton.Attack) {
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
    const idle = this.movementMove('idle');

    if ((up && down) || (left && right)) {
      return this.unsupportedResponse(identity);
    }

    if (down) {
      return move(this.attackMove('forwardThrow'));
    }

    if (up) {
      if (left) {
        return move(idle);
      }

      if (right) {
        return move(moveset.risingKick ? this.attackMove('jumpKick') : idle);
      }

      return move(moveset.primary);
    }

    if (left) {
      return move(moveset.sweep ? this.attackMove('sweep') : idle);
    }

    if (right) {
      return this.stageVariant === 0 ? this.unsupportedResponse(identity) : move(moveset.secondary);
    }

    return move(idle);
  }

  /** What the held directions alone do. */
  private movementChoice({ up, down, left, right }: HeldDirections): () => ActorSequence {
    if (left && right) {
      return this.reactionMove('heavyKnockdown');
    }

    if (up && down) {
      return left ? this.reactionMove('slidingKnockdown') : this.reactionMove('deathAnimation');
    }

    if (down) {
      return this.movementMove('heldCrouch');
    }

    if (up) {
      return left || right ? this.movementMove('runningJump') : this.movementMove('standingJump');
    }

    return left || right ? this.movementMove('walkWhileHeld') : this.movementMove('idle');
  }

  override readSelection(controls: ControlSource): ActionSelection {
    let buttons: number;

    if (this.game.session.mode.kind === 'attract') {
      buttons = this.game.input.readDemoButtons();
    } else {
      this.game.input.readActiveControls(controls);
      buttons = requiredAt(
        this.game.input.players,
        this.game.session.activePlayerOrdinal - 1,
      ).controls;

      if (opposingDirectionsHeld(buttons)) {
        return this.control.lastSelection ?? this.defaultSelection;
      }

      if (
        buttons >= ControlButton.Attack &&
        this.state.facing !== Facing.Right &&
        buttons & ControlButton.Horizontal
      ) {
        buttons ^= ControlButton.Horizontal;
      }
    }

    return this.inputSelection(buttons);
  }
}
