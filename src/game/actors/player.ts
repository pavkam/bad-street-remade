import { requiredAt } from '../encoding.js';
import { opposingDirectionsHeld } from '../input/controls.js';
import { ControlButton, Facing } from '../game-rules.js';
import type { ControlSource } from '../input/controls.js';
import { type ActionSelection, ActorSignal, Impact, SpawnBehavior } from './action.js';
import type { ActorSequence } from './actor.js';
import { PlayerAttacks } from './player-attacks.js';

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
          primary: this.combinationStrike.bind(this),
          secondary: this.forwardStrike.bind(this),
          sweep,
          risingKick,
        };
      case 'repeated':
        return {
          primary: this.repeatedStrike.bind(this),
          secondary: this.liftStrike.bind(this),
          sweep,
          risingKick,
        };
      case 'rising':
        return {
          primary: this.risingStrike.bind(this),
          secondary: this.turningStrike.bind(this),
          sweep,
          risingKick,
        };
      case 'heldLinked':
        return {
          primary: this.heldLinkedStrike.bind(this),
          secondary: this.extendedStrike.bind(this),
          sweep,
          risingKick,
        };
      case 'jumpKick':
        return {
          primary: this.jumpKick.bind(this),
          secondary: this.raisedStrike.bind(this),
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
