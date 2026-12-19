import type { UnitContext } from '../index.js';
import type { UnitState } from '../state.js';
import { Facing } from '../facing.js';
import { type ActionSelection, NO_ORDER, sameIdentity, SpawnBehavior } from '../action.js';
import { UnitSignal } from '../signal.js';
import { Impact } from '../impact.js';
import { character, type Character } from '../character.js';
import { crouch, idle, type PlayerAction } from './actions/index.js';
import {
  death,
  heavyKnockdown,
  knockedDown,
  slidingKnockdown,
  spinningHit,
} from './reactions/index.js';
import type { PlayerOrder } from './index.js';
import { unit } from '../declaration.js';
import { enterFacingRightAt } from '../entry.js';
import { UnitKind } from '../kinds.js';
import { GameParameters } from '../../parameters.js';
import { UnitSize } from '../unit-size.js';
import { spritePlacement } from '../geometry.js';
import type { Pose } from '../shared/pose-sheet.js';
import { PLAYER_START_X, StreetColumnUnits } from '../../geometry.js';
import { sheet } from './poses.js';
import type { UnitSequence } from '../unit-script.js';

/** How he starts, and stands while nobody asks for anything. */
const STAND: PlayerOrder = { action: idle, identity: NO_ORDER };

/** The player follows orders and keeps its own momentum and pose history. */
export interface PlayerUnit extends Character {
  jumpMomentum: number;
  commandUnchanged(): boolean;
}

/** Build the player with independent momentum and orders. */
export function playerUnit(game: UnitContext, state: UnitState): PlayerUnit {
  let displayedPose: Pose | undefined;
  let floorOffset = 0;
  const actor = Object.assign(character(game, state), {
    sprite(): ReturnType<typeof spritePlacement> {
      // The floor adjustment is latched when the pose first appears, even across a jump.
      if (displayedPose !== state.shownPose) {
        displayedPose = state.shownPose;
        floorOffset = state.onFloorRow ? StreetColumnUnits : 0;
      }

      return spritePlacement(state, floorOffset);
    },
    jumpMomentum: 0,

    /** Lets the momentum decay by one update's worth (never below 0). */
    afterAnimation(): void {
      const { momentumDecay } = GameParameters.jump;
      const decay = game.play.street.fastMomentum ? momentumDecay.fast : momentumDecay.normal;

      actor.jumpMomentum = Math.max(0, actor.jumpMomentum - decay);
    },

    initialBehavior(mode: SpawnBehavior): ActionSelection {
      switch (mode) {
        case SpawnBehavior.Default:
          return actor.obey(STAND);
        default:
          return actor.unknownStart(mode);
      }
    },

    /** The order now; with none to give, the last one goes on. */
    readSelection(): ActionSelection {
      const order = actor.game.orders.current(actor.state.facing);

      return order === undefined
        ? (actor.control.lastSelection ?? actor.defaultSelection)
        : actor.obey(order);
    },

    /** Whether the player is still asked for the action that is running. */
    commandUnchanged(): boolean {
      return sameIdentity(actor.readSelection().identity, actor.control.lastSelection?.identity);
    },

    answerToImpact(impact: Impact): ActionSelection | undefined {
      switch (impact) {
        case Impact.Knockdown:
          return actor.struckBy(slidingKnockdown, 'impact:Knockdown');
        case Impact.Linked:
          return actor.struckBy(heavyKnockdown, 'impact:Linked');
        case Impact.Lift:
          return actor.struckBy(spinningHit, 'impact:Lift');
        case Impact.Combination:
          return actor.struckBy(knockedDown, 'impact:Combination');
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
    },

    answerToSignal(signal: UnitSignal): ActionSelection | undefined {
      switch (signal) {
        case UnitSignal.Jump:
          return actor.select(actor.bound(crouch), 'signal:Jump', {
            facingOnRefresh: Facing.Right,
          });
        case UnitSignal.Blast:
          return actor.select(actor.bound(heavyKnockdown), 'signal:Blast', {
            facingOnRefresh: Facing.Right,
          });
        case UnitSignal.ThrowRelease:
          return undefined;
      }
    },

    *whenDead(): UnitSequence {
      yield* death(actor);
    },

    *whenTimedOut(): UnitSequence {
      yield* slidingKnockdown(actor);
    },

    obey({ action, identity, ...policy }: PlayerOrder): ActionSelection {
      return actor.select(actor.bound(action), identity, policy);
    },

    /** A reaction to a blow: the player is turned left when it ends. */
    struckBy(reaction: PlayerAction, identity: string): ActionSelection {
      return actor.select(actor.bound(reaction), identity, { facingOnRefresh: Facing.Left });
    },

    bound(action: PlayerAction): () => UnitSequence {
      return () => action(actor);
    },
  });

  return actor;
}

/** The player: the one unit a game starts where it puts it. */
export const player = unit({
  name: UnitKind.Player,
  attributes: { size: UnitSize.Player, health: GameParameters.player.maxHealth },
  poses: sheet,
  enters: {
    start: { entry: enterFacingRightAt(PLAYER_START_X) },
  },
  unit: () => playerUnit,
});
