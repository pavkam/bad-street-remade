import { requiredAt } from '../encoding.js';
import { ControlButton, Facing } from '../game-rules.js';
import type { ControlSource } from '../input/controls.js';
import { type ActionSelection, ActorSignal, Impact, SpawnBehavior } from './action.js';
import type { ActorSequence } from './actor.js';
import { PlayerAttacks } from './player-attacks.js';

/** Owns its behavior methods and mutable action context. */
const MOVESET_LEVEL = {
  intro: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
} as const;

export class PlayerActor extends PlayerAttacks {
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
        return this.select(this.slidingKnockdown.bind(this), 'impact:Knockdown', {
          facingOnRefresh: Facing.Left,
        });
      case Impact.Linked:
        return this.select(this.heavyKnockdown.bind(this), 'impact:Linked', {
          facingOnRefresh: Facing.Left,
        });
      case Impact.Airborne:
        return this.unsupportedResponse('impact:Airborne', {
          facingOnRefresh: Facing.Left,
        });
      case Impact.Lift:
        return this.select(this.spinningHitReaction.bind(this), 'impact:Lift', {
          facingOnRefresh: Facing.Left,
        });
      case Impact.Combination:
        return this.select(this.impactReaction.bind(this), 'impact:Combination', {
          facingOnRefresh: Facing.Left,
        });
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
        return this.select(this.heldCrouch.bind(this), 'signal:Jump', {
          facingOnRefresh: Facing.Right,
        });
      case ActorSignal.Blast:
        return this.select(this.heavyKnockdown.bind(this), 'signal:Blast', {
          facingOnRefresh: Facing.Right,
        });
      case ActorSignal.ThrowRelease:
        return this.unsupportedResponse('signal:ThrowRelease');
    }
  }

  protected override deathResponse(): ActionSelection {
    return this.select(this.deathAnimation.bind(this), 'death');
  }

  protected override timeoutResponse(): ActionSelection {
    return this.select(this.slidingKnockdown.bind(this), 'timeout', {
      facingOnRefresh: Facing.Left,
    });
  }

  private attackMoveset(): {
    primary: () => ActorSequence;
    secondary: () => ActorSequence;
    sweep: boolean;
    risingKick: boolean;
  } {
    switch (this.stageVariant) {
      case MOVESET_LEVEL.intro:
        return {
          primary: this.forwardHitReaction.bind(this),
          secondary: this.restoreAssetAndRefresh.bind(this),
          sweep: false,
          risingKick: false,
        };
      case MOVESET_LEVEL.one:
        return {
          primary: this.combinationStrike.bind(this),
          secondary: this.forwardStrike.bind(this),
          sweep: true,
          risingKick: false,
        };
      case MOVESET_LEVEL.two:
        return {
          primary: this.repeatedStrike.bind(this),
          secondary: this.liftStrike.bind(this),
          sweep: true,
          risingKick: false,
        };
      case MOVESET_LEVEL.three:
        return {
          primary: this.risingStrike.bind(this),
          secondary: this.turningStrike.bind(this),
          sweep: true,
          risingKick: false,
        };
      case MOVESET_LEVEL.four:
        return {
          primary: this.heldLinkedStrike.bind(this),
          secondary: this.extendedStrike.bind(this),
          sweep: true,
          risingKick: false,
        };
      case MOVESET_LEVEL.five:
        return {
          primary: this.jumpKick.bind(this),
          secondary: this.raisedStrike.bind(this),
          sweep: true,
          risingKick: true,
        };
      case MOVESET_LEVEL.six:
        return {
          primary: this.combinationStrike.bind(this),
          secondary: this.forwardStrike.bind(this),
          sweep: false,
          risingKick: false,
        };
      case MOVESET_LEVEL.seven:
        return {
          primary: this.repeatedStrike.bind(this),
          secondary: this.liftStrike.bind(this),
          sweep: false,
          risingKick: false,
        };
      case MOVESET_LEVEL.eight:
        return {
          primary: this.risingStrike.bind(this),
          secondary: this.turningStrike.bind(this),
          sweep: false,
          risingKick: false,
        };
      case MOVESET_LEVEL.nine:
        return {
          primary: this.heldLinkedStrike.bind(this),
          secondary: this.extendedStrike.bind(this),
          sweep: false,
          risingKick: false,
        };
      case MOVESET_LEVEL.ten:
        return {
          primary: this.jumpKick.bind(this),
          secondary: this.raisedStrike.bind(this),
          sweep: false,
          risingKick: true,
        };
      default:
        throw new Error('Player has no level moveset');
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
        return move(this.forwardThrow.bind(this));
      }

      if (up) {
        if (left) {
          return move(this.idle.bind(this));
        }

        if (right) {
          return move(moveset.risingKick ? this.jumpKick.bind(this) : this.idle.bind(this));
        }

        return move(moveset.primary);
      }

      if (left) {
        return move(moveset.sweep ? this.sweep.bind(this) : this.idle.bind(this));
      }

      if (right) {
        return this.stageVariant === 0
          ? this.unsupportedResponse(identity)
          : move(moveset.secondary);
      }

      return move(this.idle.bind(this));
    }

    if (left && right) {
      return move(this.heavyKnockdown.bind(this));
    }

    if (up && down) {
      return move(left ? this.slidingKnockdown.bind(this) : this.deathAnimation.bind(this));
    }

    if (down) {
      return move(this.heldCrouch.bind(this));
    }

    if (up) {
      return move(left || right ? this.runningJump.bind(this) : this.standingJump.bind(this));
    }

    return move(left || right ? this.walkWhileHeld.bind(this) : this.idle.bind(this));
  }

  protected override readSelection(controls: ControlSource): ActionSelection {
    let buttons: number;

    if (this.game.session.mode.kind === 'attract') {
      buttons = this.game.input.readDemoButtons();
    } else {
      this.game.input.readActiveControls(controls);
      buttons = requiredAt(
        this.game.input.players,
        this.game.session.activePlayerOrdinal - 1,
      ).controls;

      if (this.game.entities.classifyDirectionConflict(buttons).conflicting) {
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
