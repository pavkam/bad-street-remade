/** The buttons of the game. */
export type Button = 'up' | 'down' | 'left' | 'right' | 'attack';

/** What the game reads of its keyboard, each time it looks. */
export interface Keyboard {
  /** The buttons held down at this moment: a set of the caller's own, which later keys do not change. */
  heldButtons(): ReadonlySet<Button>;
  /**
   * Takes the oldest key pressed and not yet taken, if any: the character it types (a letter as a
   * capital, Enter as `\r`, Backspace as `\b`), else its name.
   */
  nextKey(): string | undefined;
}

/** Where the host (the page, a test) passes the keys of a person as they go down and up. */
export interface KeySource {
  /**
   * A key goes down, or repeats: `code` names its place on the keyboard and `key` what it types, as a
   * `KeyboardEvent` does. Whether the game takes the key; one it does not take is left to the host.
   */
  press(code: string, key?: string): boolean;
  /** A key goes up; whether it is one the game took as it went down. */
  release(code: string): boolean;
  /** Every key goes up: the host no longer hears the keys. */
  releaseAll(): void;
}
