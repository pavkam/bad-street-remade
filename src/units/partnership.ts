import { heldWidth, partnerOf, type UnitState } from './state.js';

/**
 * What a unit remembers of its partner: its attacker, its spawner, whoever last broadcast to it, or
 * the player. Who the partner is stands in the state (`UnitState.partner`), where the street reads it too.
 */
export class Partnership {
  /**
   * The width the partner last held, noted when the unit takes a partner (a strike, a broadcast) and
   * when it is read. A partner that has since left answers its last width.
   */
  private lastWidth = 0;

  constructor(private readonly state: UnitState) {}

  /** The unit is now partnered with `other`. */
  take(other: UnitState): void {
    this.state.partner = other;
    this.width();
  }

  /** The partner's width: the one it holds, or the last it held when it has left. */
  width(): number {
    const partner = partnerOf(this.state);

    if (partner.standing !== undefined) {
      this.lastWidth = heldWidth(partner);
    }

    return this.lastWidth;
  }
}
