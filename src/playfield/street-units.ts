import { GameParameters } from '../parameters.js';
import { simulationSteps } from '../timing.js';
import { PlayerUnit } from '../units/player/player.js';
import { advanceAnimation, prepareAction } from '../units/action-cycle.js';
import { TIMEOUT_INTERVAL_MS } from '../units/entry.js';
import type { UnitContext } from '../units/index.js';
import { UnitKind } from '../units/kinds.js';
import { standingRow } from '../geometry.js';
import { newUnitState, type UnitState } from '../units/state.js';
import type { Unit, UnitClass, UnitClasses } from '../units/unit.js';
import { isSize, sharesPlaces, SIZE_MEASURES, UnitSize } from '../units/unit-size.js';
import { ok, validateMethods, validateObject } from '../utils.js';
import type { StreetUnits } from './index.js';

const TIMEOUT_STEPS = simulationSteps(TIMEOUT_INTERVAL_MS);
const OPPONENT_SEARCH_DELAY_MS = 500;

/** Keep arrivals in order, including departed units that may still have a partner. */
export function streetUnits(unitClasses: UnitClasses, fastMomentum: () => boolean): StreetUnits {
  validateObject(unitClasses, 'unitClasses');

  if (typeof fastMomentum !== 'function') {
    throw new TypeError('fastMomentum must be a function');
  }

  const arrived = new Map<UnitState, Unit>();
  let context: UnitContext | undefined;
  let player = newUnitState(undefined);

  player.partner = player;

  function classFor(role: UnitKind | undefined): UnitClass {
    if (typeof role !== 'string') {
      throw new TypeError('role must be a string');
    }

    const registered = Object.hasOwn(unitClasses, role) && unitClasses[role];

    if (typeof registered !== 'function') {
      throw new RangeError(`No unit class is registered for unit kind ${role}`);
    }

    return registered;
  }

  const units: StreetUnits = {
    get player() {
      return player;
    },
    opponent: undefined,
    opponentCountdown: 0,
    timeoutPrescaler: TIMEOUT_STEPS,
    unitsMovedSincePicture: false,
    playerAnchorAtSnapshot: 0,

    supply(value) {
      validateMethods(value, 'value', 'randomInteger');

      ok(value.units === units && !context, 'Expected one context for this street');
      context = value;
    },

    updateOpponent() {
      if (units.opponent) {
        // Leave the bar blank for one update when a target disappears.
        if (units.opponent.role === undefined) {
          units.opponent = undefined;
        }

        return units.opponent;
      }

      ok(Number.isInteger(units.opponentCountdown) && units.opponentCountdown >= 0);

      if (units.opponentCountdown > 0) {
        units.opponentCountdown--;

        return undefined;
      }

      for (const { state } of units.enemies()) {
        if (!isSize(state.standing, UnitSize.Prop, UnitSize.Wide, UnitSize.Bubble)) {
          units.opponent = state;
          units.opponentCountdown = simulationSteps(OPPONENT_SEARCH_DELAY_MS);
          break;
        }
      }

      return units.opponent;
    },

    admit(state) {
      validateObject(state, 'state');

      const UnitClass = classFor(state.role);

      if (arrived.has(state)) {
        throw new RangeError('This state already belongs to a unit');
      }

      ok(context, 'The street has no unit context yet');

      if (state.role === UnitKind.Player) {
        player = state;
      }

      const unit = new UnitClass(context, state);

      arrived.set(state, unit);

      return unit;
    },

    unitOf(state) {
      validateObject(state, 'state');

      return arrived.get(state);
    },

    hasPlaceFor(role) {
      classFor(role);

      return role === UnitKind.Player
        ? player.role === undefined
        : units.countEnemies() < GameParameters.street.mostOthers;
    },

    countPlaced() {
      return units
        .present()
        .filter(({ state }) => state.standing && sharesPlaces(state.standing.size)).length;
    },

    groundRowOf(standing) {
      validateObject(standing, 'standing');

      if (!Object.hasOwn(SIZE_MEASURES, standing.size)) {
        throw new RangeError('Unknown standing size');
      }

      return standingRow(SIZE_MEASURES[standing.size].hangsAbove);
    },

    present() {
      return [...arrived.values()].filter(({ state }) => state.role !== undefined);
    },

    *inPlay() {
      // Snapshot before yielding. New arrivals wait and units that leave miss their turn.
      let last: Unit | undefined;

      for (const unit of units.present().reverse()) {
        if (unit.state === player) {
          last = unit;
        } else if (unit.state.role !== undefined) {
          yield unit;
        }
      }

      if (last?.state.role !== undefined) {
        yield last;
      }
    },

    *enemies() {
      for (const unit of units.inPlay()) {
        if (unit.state !== player) {
          yield unit;
        }
      }
    },

    advanceAnimations(services) {
      validateMethods(services, 'services', 'redrawLives');

      for (const unit of units.inPlay()) {
        advanceAnimation(unit, services);
      }

      const hero = units.unitOf(units.player);

      if (hero instanceof PlayerUnit && hero.state.role !== undefined) {
        const fast = fastMomentum();

        ok(typeof fast === 'boolean', 'Expected the street momentum flag');

        const { momentumDecay } = GameParameters.jump;

        hero.loseJumpMomentum(fast ? momentumDecay.fast : momentumDecay.normal);
      }
    },

    prepareActions() {
      for (const unit of units.inPlay()) {
        prepareAction(unit);
      }
    },

    showSelectedPoses() {
      for (const { state } of units.inPlay()) {
        if (state.poseChanged) {
          state.shownPose = state.selectedPose;
          state.poseChanged = false;
        }
      }
    },

    leave(state) {
      validateObject(state, 'state');

      state.role = undefined;
      state.standing = undefined;
    },

    empty() {
      for (const state of arrived.keys()) {
        units.leave(state);
      }
    },

    clear() {
      for (const [state, unit] of arrived) {
        unit.dispose();
        units.leave(state);
      }

      units.leave(player);
      arrived.clear();
    },

    triggerEnemyTimeouts(requested) {
      if (requested !== undefined) {
        validateObject(requested, 'requested');
      }

      for (const { state } of units.enemies()) {
        if (!isSize(state.standing, UnitSize.Prop) && (!requested || state.spawn === requested)) {
          state.timeout.passed = true;
        }
      }
    },

    advanceTimeouts() {
      ok(units.timeoutPrescaler > 0, 'Expected an active timeout countdown');
      units.timeoutPrescaler--;

      if (units.timeoutPrescaler !== 0) {
        return;
      }

      units.timeoutPrescaler = TIMEOUT_STEPS;

      for (const { state } of units.enemies()) {
        const { timeout } = state;

        // A timer that reached zero is disabled on the next pulse.
        if (timeout.stepsLeft !== undefined) {
          timeout.stepsLeft = timeout.stepsLeft === 0 ? undefined : timeout.stepsLeft - 1;

          if (timeout.stepsLeft === 0) {
            timeout.passed = true;
          }
        }
      }
    },

    countEnemies() {
      return [...units.enemies()].length;
    },

    hasAnyOf(spawn) {
      validateObject(spawn, 'spawn');

      return [...units.enemies()].some(({ state }) => state.spawn === spawn);
    },
  };

  return units;
}
