/** The five buttons of the game's controls. */
const BUTTONS = ['up', 'down', 'left', 'right', 'attack'] as const;

export type ButtonName = (typeof BUTTONS)[number];

/**
 * A set of held buttons: up, down, left, right and attack, so 32 possible sets. The recordings
 * store a set as a number from 0 to 31 (up 1, down 2, left 4, right 8, attack 16); the tests
 * rebuild that number (`tests/adapters/buttons.mjs`). A player action chosen by input is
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
    return ButtonSet.of(...BUTTONS.filter((held) => this[held] || held === button));
  }

  /** This set with `button` let go. */
  without(button: ButtonName): ButtonSet {
    return ButtonSet.of(...BUTTONS.filter((held) => this[held] && held !== button));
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
    return BUTTONS.every((button) => this[button] === other[button]);
  }
}

/** Where the player's actor reads the buttons held: the keyboard, or the demo's player. */
export interface Controls {
  /** The buttons held for this update. */
  readButtons(): ButtonSet;
  /**
   * Whether a person holds them: keys held against each other keep the player's last move, and an attack
   * turned away from the player's facing is mirrored. The demo's buttons are used as they are.
   */
  readonly heldByPlayer: boolean;
}
