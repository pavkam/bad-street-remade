import { GameParameters } from '../parameters.js';
import { simulationSteps } from '../timing.js';
import { advanceAnimation, prepareAction } from '../units/action-cycle.js';
import type { UnitSpawn } from '../units/entry.js';
import type { UnitContext, UnitDefinition } from '../units/index.js';
import { UnitKind } from '../units/kinds.js';
import { newUnitState, type UnitState } from '../units/state.js';
import type { Unit } from '../units/unit.js';
import { isSize, sharesPlaces, UnitSize } from '../units/unit-size.js';
import { ok, validateInteger, validateMethods, validateObject } from '../utils.js';
import type { StreetUnits } from './index.js';

/** All inactive enemies share one timeout pulse, about 889 ms apart. */
export const TIMEOUT_INTERVAL_MS = 889;

/** Round to the nearest shared street timer pulse, with at least one pulse per timeout. */
export function timeoutSteps(timeoutMilliseconds: number): number {
  validateInteger(timeoutMilliseconds, 'timeoutMilliseconds', 1);

  return Math.max(1, Math.round(timeoutMilliseconds / TIMEOUT_INTERVAL_MS));
}

const TIMEOUT_STEPS = simulationSteps(TIMEOUT_INTERVAL_MS);
const OPPONENT_SEARCH_DELAY_MS = 500;

/** Keep arrivals in order, including departed units that may still have a partner. */
export function streetUnits(
  kinds: Readonly<Record<UnitKind, UnitDefinition>>,
  context: Omit<UnitContext, 'definition'>,
): StreetUnits {
  validateMethods(context, 'context', 'randomInteger');
  validateObject(kinds, 'kinds');

  const arrived = new Map<UnitState, Unit>();
  let player = newUnitState(undefined);

  player.partner = player;

  function definitionFor(role: UnitKind | undefined): UnitDefinition {
    if (typeof role !== 'string') {
      throw new TypeError('role must be a string');
    }

    const registered = Object.hasOwn(kinds, role) && kinds[role];

    if (!registered || typeof registered.unit !== 'function') {
      throw new RangeError(`No unit factory is registered for unit kind ${role}`);
    }

    return registered;
  }

  const units: StreetUnits = {
    get player() {
      return player;
    },
    origins: new WeakMap<UnitState, UnitSpawn>(),
    opponent: undefined,
    opponentCountdown: 0,
    timeoutPrescaler: TIMEOUT_STEPS,
    unitsMovedSincePicture: false,
    playerAnchorAtSnapshot: 0,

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

      const definition = definitionFor(state.role);

      if (arrived.has(state)) {
        throw new RangeError('This state already belongs to a unit');
      }

      const unit = definition.unit({ ...context, definition }, state);

      validateObject(unit, 'unit');

      if (unit.state !== state) {
        throw new TypeError('The unit factory must return a unit with the supplied state');
      }

      if (state.role === UnitKind.Player) {
        player = state;
      }

      arrived.set(state, unit);

      return unit;
    },

    unitOf(state) {
      validateObject(state, 'state');

      return arrived.get(state);
    },

    hasPlaceFor(role) {
      definitionFor(role);

      if (role === UnitKind.Player) {
        return player.role === undefined;
      }

      const enemies = [...units.enemies()];
      const held = enemies.some((unit) => unit.weapon);

      return enemies.length + Number(held) < GameParameters.street.mostOthers;
    },

    canUseWeapon() {
      const enemies = [...units.enemies()];

      return (
        enemies.length < GameParameters.street.mostOthers &&
        !enemies.some(
          (unit) => unit.weapon !== undefined || isSize(unit.state.standing, UnitSize.Prop),
        )
      );
    },

    countPlaced() {
      return units
        .present()
        .filter(({ state }) => state.standing && sharesPlaces(state.standing.size)).length;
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

      // Resolve an already started swing before its owner can be interrupted this update.
      for (const unit of units.enemies()) {
        if (unit.weapon && !unit.weapon.advance()) {
          unit.weapon = undefined;
        }
      }

      for (const unit of units.inPlay()) {
        advanceAnimation(unit, services);

        if (unit.state.role !== undefined) {
          unit.afterAnimation?.();
        }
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
        if (
          !isSize(state.standing, UnitSize.Prop) &&
          (!requested || units.origins.get(state) === requested)
        ) {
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

      return [...units.enemies()].some(({ state }) => units.origins.get(state) === spawn);
    },
  };

  return units;
}
