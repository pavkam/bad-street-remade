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

/** Builds the unit for each record from its kind's class and knows which unit drives which record. */
export class UnitRoster {
  /** A unit that has left the street stays the unit of its record, for whoever is still partnered with it. */
  private readonly instances = new WeakMap<Slot, Unit>();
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

  /** The unit in a place, if one was made for the record there. */
  get(index: number): Unit | undefined {
    return this.unitOf(this.game.slots.at(index));
  }

  /** The unit of a record, if one was made for it; a unit that has left is still its record's. */
  unitOf(slot: Slot): Unit | undefined {
    return this.instances.get(slot);
  }

  release(index: number): void {
    const slot = this.game.slots.at(index);

    this.instances.get(slot)?.dispose();
    this.instances.delete(slot);
  }

  create(index: number): Unit {
    return this.of(this.game.slots.at(index));
  }

  /** A stage begins: the units of the last one stop for good. */
  clear(): void {
    for (const slot of this.game.slots.items) {
      this.instances.get(slot)?.dispose();
      this.instances.delete(slot);
    }
  }

  /** The unit of a record, made when the record has none yet. */
  of(slot: Slot): Unit {
    const current = this.instances.get(slot);

    if (current) {
      return current;
    }

    const UnitClass = slot.role === undefined ? undefined : this.game.unitClasses[slot.role];

    if (!UnitClass) {
      throw new RangeError(`No unit class is registered for unit kind ${String(slot.role)}`);
    }

    if (!this.context) {
      throw new Error('The roster has no unit context yet');
    }

    const unit = new UnitClass(this.context, slot);

    this.instances.set(slot, unit);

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
