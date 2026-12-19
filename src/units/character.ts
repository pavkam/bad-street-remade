import type { UnitContext } from './index.js';
import type { UnitState } from './state.js';
import { measureFarAnchor, measureNearAnchor } from './geometry.js';
import { heldStrike } from '../sounds/index.js';
import type { Hit } from './hit.js';
import { requiredNamed } from '../utils.js';
import { baseUnit, type Unit } from './unit.js';
import type { SpawnBehavior } from './action.js';
import { Facing } from './facing.js';
import type { UnitKind } from './kinds.js';
import type { ShiftedFrame } from './shared/frames.js';
import type { Pose } from './shared/pose-sheet.js';
import { ActionLock, heldWidth, Interruption, isDepleted, partnerOf } from './state.js';
import { worldCoordinate, wrapPage, wrapStep } from '../geometry.js';
import type { UnitSequence } from './unit-script.js';

interface LaunchedSpawn {
  /** What appears: a kind with one spawn, named like it (a `companion`, a thrown thing). */
  readonly kind: UnitKind;
  readonly behavior: SpawnBehavior;
  readonly xOffset: number;
  /** World units above the thrower's anchor where the thrown thing appears (negative: below it). */
  readonly yOffset: number;
  readonly inheritFacing: boolean;
}

/**
 * A unit that lives: the player and every enemy. It has stamina to lose, it can be held and thrown,
 * and it throws things. A projectile and a prop do none of that.
 */
export interface Character extends Unit {
  playSteps(steps: readonly ShiftedFrame[], hit?: Hit): UnitSequence;
  launch(spawn: LaunchedSpawn): boolean;
  alignPartnerAnchor(pose: Pose): void;
  endHeldStrikeSound(): void;
  loseStamina(damage: number): void;
  isStaminaDepleted(): boolean;
}

/** Build the health, launch and partner behavior for a living unit. */
export function character(game: UnitContext, state: UnitState): Character {
  const actor = Object.assign(baseUnit(game, state), {
    // ---- The verbs its moves use -------------------------------------------------------------------

    /** Shows each step's pose after its shift, striking with `hit` after every pose when given. */
    *playSteps(steps: readonly ShiftedFrame[], hit?: Hit): UnitSequence {
      for (const { frame, shiftBefore } of steps) {
        if (shiftBefore !== undefined) {
          actor.nudge(shiftBefore);
        }

        yield actor.presentFrame(frame);

        if (hit !== undefined) {
          actor.strike(hit);
        }
      }
    },

    /** Puts a linked thing into play beside it: a blade, a purse, a ball. False when it could not. */
    launch(spawn: LaunchedSpawn): boolean {
      const made = actor.game.spawner.launch(
        requiredNamed(actor.game.spawns, spawn.kind),
        spawn.behavior,
      );

      if (made === undefined) {
        return false;
      }

      const created = made.state;

      created.actionMode = Interruption.ByNothing;
      created.actionLockTicks = ActionLock.MadeByUnit;
      created.direction = actor.state.direction;
      actor.becomePartnerOf(made);
      created.motion.framesLeft = actor.state.motion.framesLeft;
      created.motion.speed = actor.state.motion.speed;
      const facing = spawn.inheritFacing ? actor.state.facing : Facing.Right;
      // Facing left, the thrown thing is placed from the thrower's far edge back to its own far edge.
      const offset =
        facing === Facing.Right
          ? spawn.xOffset
          : heldWidth(actor.state) - spawn.xOffset - heldWidth(created);

      made.appearAt({
        // The thrown thing appears across the world's seam when its thrower stands within reach of it.
        x: worldCoordinate(actor.state.x + offset),
        // Rows count down the page: one thrown from the bottom row appears at the top (as the ball does, below).
        y: wrapPage(actor.state.y - spawn.yOffset),
        facing,
      });

      return true;
    },

    /** Lines the partner's anchor up with `pose`'s: the held and pushed victims use the player's. */
    alignPartnerAnchor(pose: Pose): void {
      if (actor.state.blow.anchorShift === undefined) {
        return;
      }

      const partner = partnerOf(actor.state);
      // A byte, see `Blow.strikerAnchorX`.
      const ownX = wrapPage(actor.state.x);
      const correction =
        partner.seen.facing === Facing.Right
          ? actor.state.blow.strikerAnchorX +
            actor.state.blow.anchorShift -
            measureNearAnchor(actor.state, pose) -
            ownX
          : actor.state.blow.strikerAnchorX +
            actor.partnerWidth() -
            actor.state.blow.anchorShift -
            measureFarAnchor(actor.state, pose) -
            ownX;

      // A byte, see `Blow.strikerAnchorX`: a correction past 127 turns into a step the other way.
      actor.state.horizontalDelta = wrapStep(actor.state.horizontalDelta + correction);
    },

    /** Ends the sound of a held strike, which plays on until the hold is over. */
    endHeldStrikeSound(): void {
      actor.game.audio.stop(heldStrike);
    },

    /** Takes stamina from it, never below zero. */
    loseStamina(damage: number): void {
      actor.state.health = Math.max(0, actor.state.health - damage);
    },

    /** Whether the unit's stamina has run out (see isDepleted). */
    isStaminaDepleted(): boolean {
      return isDepleted(actor.state.health);
    },
  });

  return actor;
}
