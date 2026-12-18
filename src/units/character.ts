import { seeAtEntry } from '../streets/playfield/spawner.js';
import { heldStrike } from '../sounds/index.js';
import type { Hit } from '../combat/index.js';
import { requiredNamed } from '../utils.js';
import { Unit } from './unit.js';
import type { SpawnBehavior } from './action.js';
import { Facing } from './facing.js';
import type { UnitKind } from './kinds.js';
import type { ShiftedFrame } from './shared/frames.js';
import type { Pose } from './shared/pose-sheet.js';
import { ActionLock, heldWidth, Interruption, isDepleted, partnerOf } from './state.js';
import { worldCoordinate, wrapPage, wrapStep } from './world.js';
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
export abstract class Character extends Unit {
  // ---- The verbs its moves use -------------------------------------------------------------------

  /** Shows each step's pose after its shift, striking with `hit` after every pose when given. */
  *playSteps(steps: readonly ShiftedFrame[], hit?: Hit): UnitSequence {
    for (const { frame, shiftBefore } of steps) {
      if (shiftBefore !== undefined) {
        this.nudge(shiftBefore);
      }

      yield this.presentFrame(frame);

      if (hit !== undefined) {
        this.strike(hit);
      }
    }
  }

  /** Puts a linked thing into play beside it: a blade, a purse, a ball. False when it could not. */
  launch(spawn: LaunchedSpawn): boolean {
    const created = this.game.slots.highestFree();
    const thrown = requiredNamed(this.game.spawns, spawn.kind);

    if (
      created === undefined ||
      this.game.spawner.spawn(created, thrown, spawn.behavior) === 'retry'
    ) {
      return false;
    }

    created.actionMode = Interruption.ByNothing;
    created.actionLockTicks = ActionLock.MadeByUnit;
    created.direction = this.state.direction;
    this.becomePartnerOf(created);
    created.motion.framesLeft = this.state.motion.framesLeft;
    created.motion.speed = this.state.motion.speed;
    const facing = spawn.inheritFacing ? this.state.facing : Facing.Right;

    created.facing = facing;
    created.seen.facing = facing;
    // Facing left, the thrown thing is placed from the thrower's far edge back to its own far edge.
    const offset =
      facing === Facing.Right
        ? spawn.xOffset
        : heldWidth(this.state) - spawn.xOffset - heldWidth(created);

    // The thrown thing appears across the world's seam when its thrower stands within reach of it.
    created.x = worldCoordinate(this.state.x + offset);
    // Rows count down the page: one thrown from the bottom row appears at the top (as the ball does, below).
    created.y = wrapPage(this.state.y - spawn.yOffset);
    seeAtEntry(created, 'launch');

    return true;
  }

  /** Lines the partner's anchor up with `pose`'s: the held and pushed victims use the player's. */
  alignPartnerAnchor(pose: Pose): void {
    if (this.state.blow.anchorShift === undefined) {
      return;
    }

    const partner = partnerOf(this.state);
    // A byte, see `Blow.strikerAnchorX`.
    const ownX = wrapPage(this.state.x);
    const correction =
      partner.seen.facing === Facing.Right
        ? this.state.blow.strikerAnchorX +
          this.state.blow.anchorShift -
          this.game.geometry.measureNearAnchor(this.state, pose) -
          ownX
        : this.state.blow.strikerAnchorX +
          this.partnership.width() -
          this.state.blow.anchorShift -
          this.game.geometry.measureFarAnchor(this.state, pose) -
          ownX;

    // A byte, see `Blow.strikerAnchorX`: a correction past 127 turns into a step the other way.
    this.state.horizontalDelta = wrapStep(this.state.horizontalDelta + correction);
  }

  /** Ends the sound of a held strike, which plays on until the hold is over. */
  endHeldStrikeSound(): void {
    this.game.audio.stop(heldStrike);
  }

  /** Takes stamina from it, never below zero. */
  loseStamina(damage: number): void {
    this.state.health = Math.max(0, this.state.health - damage);
  }

  /** Whether the unit's stamina has run out (see isDepleted). */
  isStaminaDepleted(): boolean {
    return isDepleted(this.state.health);
  }
}
