import { simulationSteps } from '../timing.js';
import type { UnitContext, UnitsInStreet } from '../units/index.js';
import { newUnitState, type UnitState } from '../units/state.js';
import { isSize, SIZE_MEASURES, type Standing, UnitSize } from '../units/unit-size.js';
import { GameParameters } from '../parameters.js';
import { prepareAction } from '../units/action-cycle.js';
import { standingRow } from '../units/landmarks.js';
import { ok } from '../utils.js';
import { TIMEOUT_INTERVAL_MS, type UnitSpawn } from '../units/entry.js';
import type { Unit, UnitClasses } from '../units/unit.js';
import { UnitKind } from '../units/kinds.js';

const TIMEOUT_STEPS = simulationSteps(TIMEOUT_INTERVAL_MS);
const OPPONENT_SEARCH_DELAY_MS = 500;

/** The street has room for this many units that use it; a spawn waits otherwise. */
export const MAX_ROOM_HOLDERS = 2;

/**
 * Everyone in the street: the player and whoever else has come in, in the order they came. It makes
 * each unit from the class of its kind, states the order of play, and keeps what the units share.
 */
export class StreetUnits implements UnitsInStreet {
  constructor(private readonly unitClasses: UnitClasses) {
    this.player.partner = this.player;
  }

  private context: UnitContext | undefined;

  /**
   * Hands over the context the units are made with, once the game is complete. The cycle is real: a
   * unit reaches the other units through its context (`units`), and the context holds the parts that
   * were built with this list.
   */
  supply(context: UnitContext): void {
    this.context = context;
  }

  /**
   * Everyone who came in since the stage began, in that order. One that has left has no role; it stays
   * here until the next stage, for whoever is still partnered with it.
   */
  private readonly arrived = new Map<UnitState, Unit>();

  /**
   * The player's state. It stays when the player is gone: the camera and the enemies still look where he
   * was, and a reader that needs him there tests the role first. Until he first comes in it is a state
   * that no unit has.
   */
  player: UnitState = newUnitState(undefined);

  /** Follow the most recent target of a player hit, or find a fighter when no target remains. */
  opponent: UnitState | undefined;
  /** Counts down only while searching. Losing a target or restarting play preserves this delay. */
  opponentCountdown = 0;

  /** Once a frame, keep the current opponent or look for the newest live fighter. */
  updateOpponent(): UnitState | undefined {
    if (this.opponent !== undefined) {
      // A disappearing opponent leaves the bar blank for at least this frame.
      if (this.opponent.role === undefined) {
        this.opponent = undefined;
      }

      return this.opponent;
    }

    ok(Number.isInteger(this.opponentCountdown) && this.opponentCountdown >= 0);

    if (this.opponentCountdown > 0) {
      this.opponentCountdown--;

      return undefined;
    }

    for (const { state } of this.enemies()) {
      if (!isSize(state.standing, UnitSize.Prop, UnitSize.Wide, UnitSize.Bubble)) {
        this.opponent = state;
        this.opponentCountdown = simulationSteps(OPPONENT_SEARCH_DELAY_MS);
        break;
      }
    }

    return this.opponent;
  }

  /**
   * A unit comes in with the state made for it, and is made from the class of its kind. The player's
   * state is `player` from here on.
   */
  admit(state: UnitState): Unit {
    const UnitClass = state.role === undefined ? undefined : this.unitClasses[state.role];

    if (!UnitClass) {
      throw new RangeError(`No unit class is registered for unit kind ${String(state.role)}`);
    }

    if (!this.context) {
      throw new Error('The street has no unit context yet');
    }

    if (state.role === UnitKind.Player) {
      this.player = state;
    }

    const unit = new UnitClass(this.context, state);

    this.arrived.set(state, unit);

    return unit;
  }

  /** The unit a state belongs to; one that has left is still its state's. */
  unitOf(state: UnitState): Unit | undefined {
    return this.arrived.get(state);
  }

  /** Whether one more may come in: the player while he is not here, another while the street is not full. */
  hasPlaceFor(role: UnitKind): boolean {
    return role === UnitKind.Player
      ? this.player.role === undefined
      : this.countEnemies() < GameParameters.street.mostOthers;
  }

  /** How many of those in the street use its room. */
  roomHolders(): number {
    return this.present().filter(
      ({ state }) => state.standing !== undefined && SIZE_MEASURES[state.standing.size].usesRoom,
    ).length;
  }

  /** Simulation steps until the next shared timeout pulse. */
  private timeoutPrescaler: number = TIMEOUT_STEPS;

  /** The row a unit holding `standing` stands on: the street row less what its picture hangs above it, or the floor row. */
  groundRowOf(standing: Standing): number {
    return standingRow(SIZE_MEASURES[standing.size].hangsAbove);
  }

  /**
   * Whether units moved since the last picture: set where the actions advance, cleared when the
   * picture's positions are prepared. A pending step is taken only while it is set.
   */
  unitsMovedSincePicture = false;
  /**
   * The player's anchor correction as the last snapshot of the pictures' geometry left it: 0 while
   * the player faces right, the street's left edge while he faces left. It is set
   * only by the snapshot, so it is stale between the player's spawn (which
   * sets his facing too) and the next snapshot; the street-edge check reads it as it is.
   */
  playerAnchorAtSnapshot = 0;

  /** Everyone in the street, in the order they came in. */
  present(): Unit[] {
    return [...this.arrived.values()].filter(({ state }) => state.role !== undefined);
  }

  /**
   * Everyone in the street, in the order of play: the others from the newest to the oldest, then the
   * player. The one place that states the order; every walk over the units goes through it. It walks
   * those who are here when it starts: one that leaves before its turn is passed over, and one that
   * comes in during the walk (a thing another unit throws) waits for the next walk.
   */
  *inPlay(): Generator<Unit> {
    const here = this.present();
    const player = here.filter(({ state }) => state === this.player);
    const others = here.filter(({ state }) => state !== this.player).reverse();

    for (const unit of [...others, ...player]) {
      if (unit.state.role !== undefined) {
        yield unit;
      }
    }
  }

  /** Those in the street that are not the player, in the same order. */
  *enemies(): Generator<Unit> {
    for (const unit of this.inPlay()) {
      if (unit.state !== this.player) {
        yield unit;
      }
    }
  }

  /** Every unit takes the requests made of it and settles what it does next. */
  prepareActions(): void {
    for (const unit of this.inPlay()) {
      prepareAction(unit);
    }
  }

  /**
   * Shows the selected pose of every unit whose pose changed, and clears its change mark.
   */
  showSelectedPoses(): void {
    for (const { state } of this.inPlay()) {
      if (state.poseChanged) {
        state.shownPose = state.selectedPose;
      }

      state.poseChanged = false;
    }
  }

  /**
   * The unit leaves the street: from here on it has no role and no size. The room it held is given back
   * by the caller first (`leaveRoom`).
   */
  leave(state: UnitState): void {
    state.role = undefined;
    state.standing = undefined;
  }

  /** Everyone leaves; what the units were doing is kept until the next stage clears it. */
  empty(): void {
    for (const state of this.arrived.keys()) {
      this.leave(state);
    }
  }

  /** A stage begins: the units of the last one stop for good, and nobody is in the street. */
  clear(): void {
    for (const [state, unit] of this.arrived) {
      unit.dispose();
      this.leave(state);
    }

    this.leave(this.player);
    this.arrived.clear();
  }

  /** Send a wave away. Props and the player never take part in an enemy timeout. */
  triggerEnemyTimeouts(requested?: UnitSpawn): void {
    for (const { state } of this.enemies()) {
      if (isSize(state.standing, UnitSize.Prop)) {
        continue;
      }

      if (requested === undefined || state.spawn === requested) {
        state.timeout.passed = true;
      }
    }
  }

  /** Decrement active timers on the shared street schedule. */
  advanceTimeouts(): void {
    this.timeoutPrescaler--;

    if (this.timeoutPrescaler !== 0) {
      return;
    }

    this.timeoutPrescaler = TIMEOUT_STEPS;

    for (const { state } of this.enemies()) {
      const stepsLeft = state.timeout.stepsLeft;

      if (stepsLeft === undefined) {
        continue;
      }

      // A timer that has already run out counts down once more and from then on is disabled.
      const remaining = stepsLeft === 0 ? undefined : stepsLeft - 1;

      state.timeout.stepsLeft = remaining;

      if (remaining === 0) {
        state.timeout.passed = true;
      }
    }
  }

  countEnemies(): number {
    return [...this.enemies()].length;
  }

  /** Whether a unit that came by `spawn` is in the street. */
  hasAnyOf(spawn: UnitSpawn): boolean {
    return [...this.enemies()].some(({ state }) => state.spawn === spawn);
  }
}
