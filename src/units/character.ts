import type { UnitContext } from './index.js';
import type { UnitState } from './state.js';
import { measureFarAnchor, measureNearAnchor } from './geometry.js';
import { heldStrike } from '../sounds/index.js';
import type { Hit } from './hit.js';
import { baseUnit, type Unit } from './unit.js';
import { Facing } from './facing.js';
import type { ShiftedFrame } from './shared/frames.js';
import type { Pose } from './shared/pose-sheet.js';
import { isDepleted, partnerOf } from './state.js';
import { wrapPage, wrapStep } from '../geometry.js';
import type { UnitSequence } from './unit-script.js';

/**
 * A unit that lives: the player and every enemy. It has stamina to lose, it can be held and thrown,
 * and it can attack. Projectiles and props use the common unit instead.
 */
export interface Character extends Unit {
  playSteps(steps: readonly ShiftedFrame[], hit?: Hit): UnitSequence;
  alignPartnerAnchor(pose: Pick<Pose, 'anchor'>): void;
  followPartner(): void;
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

    /** Line up the held or pushed unit with its partner using the move's contact anchor. */
    alignPartnerAnchor(pose: Pick<Pose, 'anchor'>): void {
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

    /** Moves as far as the partner has since its blow, after `alignPartnerAnchor` lined up with that. */
    followPartner(): void {
      const partner = partnerOf(actor.state);
      const moved = wrapStep(wrapPage(partner.x) - actor.state.blow.strikerAnchorX);

      actor.state.horizontalDelta = wrapStep(actor.state.horizontalDelta + moved);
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
