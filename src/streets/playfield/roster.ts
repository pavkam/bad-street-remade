import { prepareAction } from '../../units/action-cycle.js';
import type { Slot } from '../../units/state.js';
import type { Slots } from './slots.js';
import type { Unit, UnitClasses } from '../../units/unit.js';
import type { UnitContext } from '../../units/index.js';

/** What the roster reads of the game: the slots and the classes it builds units from. */
interface UnitRosterContext {
  readonly slots: Pick<Slots, 'items' | 'at' | 'inUse'>;
  readonly unitClasses: UnitClasses;
}

/** Builds the unit for each occupied slot from its kind's class and owns each live instance. */
export class UnitRoster {
  private readonly instances = new Map<number, Unit>();
  private context: UnitContext | undefined;

  constructor(private readonly game: UnitRosterContext) {}

  /**
   * Hands the roster the context its units are made with, once the game is complete. The cycle is
   * real: a unit reaches the other units through its context (`units`), and the context holds the
   * parts that were built with this roster.
   */
  supply(context: UnitContext): void {
    this.context = context;
  }

  get(index: number): Unit | undefined {
    return this.instances.get(index);
  }

  release(index: number): void {
    this.instances.get(index)?.dispose();
    this.instances.delete(index);
  }

  clear(): void {
    for (const unit of this.instances.values()) {
      unit.dispose();
    }

    this.instances.clear();
  }

  /** The unit in a slot, made when the slot has none yet. */
  of(slot: Slot): Unit {
    return this.create(slot.index);
  }

  create(index: number): Unit {
    const current = this.instances.get(index);

    if (current) {
      return current;
    }

    const state = this.game.slots.at(index);
    const UnitClass = state.role === undefined ? undefined : this.game.unitClasses[state.role];

    if (!UnitClass) {
      throw new RangeError(`No unit class is registered for unit kind ${String(state.role)}`);
    }

    if (!this.context) {
      throw new Error('The roster has no unit context yet');
    }

    const unit = new UnitClass(this.context, state);

    this.instances.set(index, unit);

    return unit;
  }

  /** Visit occupied slots lazily so a unit can leave or enter during the walk. */
  *inUse(): Generator<Unit> {
    for (const slot of this.game.slots.inUse()) {
      yield this.of(slot);
    }
  }

  prepareActions(): void {
    for (const unit of this.inUse()) {
      prepareAction(unit);
    }
  }
}
