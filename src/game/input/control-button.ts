/** The five buttons of the game's controls. */
export type ButtonName = 'up' | 'down' | 'left' | 'right' | 'attack';

/**
 * A set of held buttons: up, down, left, right and attack, so 32 possible sets. The original kept
 * a set as the low five bits of a byte (up 1, down 2, left 4, right 8, attack 16, so 0 to 31); the
 * tests rebuild that byte (`tests/adapters/buttons.mjs`). A player action chosen by input is
 * identified by the set that chose it, and two selections are the same action when their sets are
 * equal.
 */
export class ButtonSet {
  /** No button held. */
  static readonly none = new ButtonSet(false, false, false, false, false);

  private constructor(
    readonly up: boolean,
    readonly down: boolean,
    readonly left: boolean,
    readonly right: boolean,
    readonly attack: boolean,
  ) {}

  /** The set holding exactly these buttons. */
  static of(...held: readonly ButtonName[]): ButtonSet {
    return new ButtonSet(
      held.includes('up'),
      held.includes('down'),
      held.includes('left'),
      held.includes('right'),
      held.includes('attack'),
    );
  }

  /** This set with `button` held. */
  with(button: ButtonName): ButtonSet {
    return this.set(button, true);
  }

  /** This set with `button` let go. */
  without(button: ButtonName): ButtonSet {
    return this.set(button, false);
  }

  /** Whether left or right is held. */
  get horizontal(): boolean {
    return this.left || this.right;
  }

  /** Whether up and down, or left and right, are held together; the player then keeps its last move. */
  get opposing(): boolean {
    return (this.up && this.down) || (this.left && this.right);
  }

  /** Whether down is the only button held. */
  get onlyDown(): boolean {
    return this.equals(ButtonSet.of('down'));
  }

  /**
   * Left and right each toggled. With exactly one of them held (the only case that reaches it, since
   * both together is `opposing`) it turns the held one into the other.
   */
  mirrored(): ButtonSet {
    return new ButtonSet(this.up, this.down, !this.left, !this.right, this.attack);
  }

  equals(other: ButtonSet): boolean {
    return (
      this.up === other.up &&
      this.down === other.down &&
      this.left === other.left &&
      this.right === other.right &&
      this.attack === other.attack
    );
  }

  private set(button: ButtonName, held: boolean): ButtonSet {
    return new ButtonSet(
      button === 'up' ? held : this.up,
      button === 'down' ? held : this.down,
      button === 'left' ? held : this.left,
      button === 'right' ? held : this.right,
      button === 'attack' ? held : this.attack,
    );
  }
}
