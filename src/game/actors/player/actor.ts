import { forwardHitReaction } from '../combat/knockback.js';
import type { ControlSource } from '../../input/controls.js';
import { ButtonSet } from '../../input/control-button.js';
import { Facing } from '../../entities/motion-rules.js';
import {
  type ActionIdentity,
  type ActionSelection,
  ActorSignal,
  Impact,
  Interruption,
  SpawnBehavior,
} from '../action.js';
import type { ActorSequence } from '../actor.js';
import { PlayerAttackMoves } from './attacks.js';
import { heldCrouch, idle, runningJump, standingJump, walkWhileHeld } from './movement.js';
import { PlayerReactionMoves } from './reactions.js';
import { CombatantActor } from '../combatant.js';

/** A move of the player: the script of one action. */
type PlayerMove = (player: PlayerActor) => ActorSequence;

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

type ReactionMoveName =
  | 'heavyKnockdown'
  | 'slidingKnockdown'
  | 'deathAnimation'
  | 'spinningHitReaction'
  | 'impactReaction';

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

const STREET_STRIKES: readonly ({ family: StrikeFamily; sweep: boolean } | null)[] = [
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
  readonly reactionMoves = new PlayerReactionMoves(this);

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
        return this.struckBy('slidingKnockdown', 'impact:Knockdown');
      case Impact.Linked:
        return this.struckBy('heavyKnockdown', 'impact:Linked');
      case Impact.Airborne:
        return undefined;
      case Impact.Lift:
        return this.struckBy('spinningHitReaction', 'impact:Lift');
      case Impact.Combination:
        return this.struckBy('impactReaction', 'impact:Combination');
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
        return this.select(
          this.reactionMoves.heavyKnockdown.bind(this.reactionMoves),
          'signal:Blast',
          {
            facingOnRefresh: Facing.Right,
          },
        );
      case ActorSignal.ThrowRelease:
        return undefined;
    }
  }

  override deathResponse(): ActionSelection {
    return this.select(this.reactionMoves.deathAnimation.bind(this.reactionMoves), 'death');
  }

  override timeoutResponse(): ActionSelection {
    return this.select(this.reactionMoves.slidingKnockdown.bind(this.reactionMoves), 'timeout', {
      facingOnRefresh: Facing.Left,
    });
  }

  /** A reaction to a blow: the player is turned left when the move ends. */
  private struckBy(name: ReactionMoveName, identity: string): ActionSelection {
    return this.select(this.reactionMove(name), identity, { facingOnRefresh: Facing.Left });
  }

  private attackMove(name: AttackMoveName): () => ActorSequence {
    return this.attackMoves[name].bind(this.attackMoves);
  }

  private bound(move: PlayerMove): () => ActorSequence {
    return () => move(this);
  }

  private reactionMove(name: ReactionMoveName): () => ActorSequence {
    return this.reactionMoves[name].bind(this.reactionMoves);
  }

  /** A street without moves: the attack button knocks the player forward as it does an enemy. */
  private *knockedForward(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    yield* forwardHitReaction(this);
  }

  private attackMoveset(): {
    primary: () => ActorSequence;
    secondary: () => ActorSequence;
    sweep: boolean;
    risingKick: boolean;
  } {
    const level = STREET_STRIKES[this.streetId];

    if (level === undefined) {
      throw new Error('Player has no level moveset');
    }

    if (level === null) {
      return {
        primary: () => this.knockedForward(),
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
      return move(this.attackMove('forwardThrow'));
    }

    if (up) {
      if (left) {
        return move(stand);
      }

      if (right) {
        return move(moveset.risingKick ? this.attackMove('jumpKick') : stand);
      }

      return move(moveset.primary);
    }

    if (left) {
      return move(moveset.sweep ? this.attackMove('sweep') : stand);
    }

    if (right) {
      return this.streetId === 0 ? this.noMove(identity) : move(moveset.secondary);
    }

    return move(stand);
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
      return this.bound(heldCrouch);
    }

    if (up) {
      return left || right ? this.bound(runningJump) : this.bound(standingJump);
    }

    return left || right ? this.bound(walkWhileHeld) : this.bound(idle);
  }

  override readSelection(controls: ControlSource): ActionSelection {
    let buttons: ButtonSet;

    if (this.game.session.mode.kind === 'attract') {
      buttons = this.game.input.readDemoButtons();
    } else {
      this.game.input.readActiveControls(controls);
      buttons = this.game.input.controls;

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
