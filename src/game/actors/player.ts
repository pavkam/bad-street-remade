import { requiredAt } from '../encoding.js';
import { ControlButton } from '../input/control-button.js';
import { type ControlSource, opposingDirectionsHeld } from '../input/controls.js';
import { Facing } from '../entities/motion-rules.js';
import { type ActionSelection, ActorSignal, Impact, SpawnBehavior } from './action.js';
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
  readonly attacksMoves = new PlayerAttackMoves(this);
  readonly movementMoves = new PlayerMovementMoves(this);
  readonly reactionsMoves = new PlayerReactionMoves(this);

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
          this.reactionsMoves.slidingKnockdown.bind(this.reactionsMoves),
          'impact:Knockdown',
          {
            facingOnRefresh: Facing.Left,
          },
        );
      case Impact.Linked:
        return this.select(
          this.reactionsMoves.heavyKnockdown.bind(this.reactionsMoves),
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
          this.reactionsMoves.spinningHitReaction.bind(this.reactionsMoves),
          'impact:Lift',
          {
            facingOnRefresh: Facing.Left,
          },
        );
      case Impact.Combination:
        return this.select(
          this.reactionsMoves.impactReaction.bind(this.reactionsMoves),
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
          this.reactionsMoves.heavyKnockdown.bind(this.reactionsMoves),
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
    return this.select(this.reactionsMoves.deathAnimation.bind(this.reactionsMoves), 'death');
  }

  protected override timeoutResponse(): ActionSelection {
    return this.select(this.reactionsMoves.slidingKnockdown.bind(this.reactionsMoves), 'timeout', {
      facingOnRefresh: Facing.Left,
    });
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
    const risingKick = family === 'jumpKick';

    switch (family) {
      case 'combination':
        return {
          primary: this.attacksMoves.combinationStrike.bind(this.attacksMoves),
          secondary: this.attacksMoves.forwardStrike.bind(this.attacksMoves),
          sweep,
          risingKick,
        };
      case 'repeated':
        return {
          primary: this.attacksMoves.repeatedStrike.bind(this.attacksMoves),
          secondary: this.attacksMoves.liftStrike.bind(this.attacksMoves),
          sweep,
          risingKick,
        };
      case 'rising':
        return {
          primary: this.attacksMoves.risingStrike.bind(this.attacksMoves),
          secondary: this.attacksMoves.turningStrike.bind(this.attacksMoves),
          sweep,
          risingKick,
        };
      case 'heldLinked':
        return {
          primary: this.attacksMoves.heldLinkedStrike.bind(this.attacksMoves),
          secondary: this.attacksMoves.extendedStrike.bind(this.attacksMoves),
          sweep,
          risingKick,
        };
      case 'jumpKick':
        return {
          primary: this.attacksMoves.jumpKick.bind(this.attacksMoves),
          secondary: this.attacksMoves.raisedStrike.bind(this.attacksMoves),
          sweep,
          risingKick,
        };
    }
  }

  private inputSelection(buttons: number): ActionSelection {
    const identity = { kind: 'input', buttons } as const;
    const move = (method: () => ActorSequence): ActionSelection =>
      this.select(method, identity, {
        allowsLinkedFollowup: buttons !== ControlButton.Down,
      });
    const up = Boolean(buttons & ControlButton.Up);
    const down = Boolean(buttons & ControlButton.Down);
    const left = Boolean(buttons & ControlButton.Left);
    const right = Boolean(buttons & ControlButton.Right);

    if (buttons & ControlButton.Attack) {
      const moveset = this.attackMoveset();

      if ((up && down) || (left && right)) {
        return this.unsupportedResponse(identity);
      }

      if (down) {
        return move(this.attacksMoves.forwardThrow.bind(this.attacksMoves));
      }

      if (up) {
        if (left) {
          return move(this.movementMoves.idle.bind(this.movementMoves));
        }

        if (right) {
          return move(
            moveset.risingKick
              ? this.attacksMoves.jumpKick.bind(this.attacksMoves)
              : this.movementMoves.idle.bind(this.movementMoves),
          );
        }

        return move(moveset.primary);
      }

      if (left) {
        return move(
          moveset.sweep
            ? this.attacksMoves.sweep.bind(this.attacksMoves)
            : this.movementMoves.idle.bind(this.movementMoves),
        );
      }

      if (right) {
        return this.stageVariant === 0
          ? this.unsupportedResponse(identity)
          : move(moveset.secondary);
      }

      return move(this.movementMoves.idle.bind(this.movementMoves));
    }

    if (left && right) {
      return move(this.reactionsMoves.heavyKnockdown.bind(this.reactionsMoves));
    }

    if (up && down) {
      return move(
        left
          ? this.reactionsMoves.slidingKnockdown.bind(this.reactionsMoves)
          : this.reactionsMoves.deathAnimation.bind(this.reactionsMoves),
      );
    }

    if (down) {
      return move(this.movementMoves.heldCrouch.bind(this.movementMoves));
    }

    if (up) {
      return move(
        left || right
          ? this.movementMoves.runningJump.bind(this.movementMoves)
          : this.movementMoves.standingJump.bind(this.movementMoves),
      );
    }

    return move(
      left || right
        ? this.movementMoves.walkWhileHeld.bind(this.movementMoves)
        : this.movementMoves.idle.bind(this.movementMoves),
    );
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
