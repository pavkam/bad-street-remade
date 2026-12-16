import type { ScorePlayer } from './audio/score-player.js';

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

/** The controls the player chose in the menu. */
export type InputDevice = 'keyboard' | 'joystick';

/** The other device: the menu's third option switches between the two. */
export function otherInputDevice(device: InputDevice): InputDevice {
  return device === 'keyboard' ? 'joystick' : 'keyboard';
}

/**
 * The key that gets a player out of what is on the screen: it leaves a stage for the menu, ends a
 * wait (a stage card, the time bonus, the high-score table) and ends the typing of a name. No screen
 * names it.
 */
export const LEAVE_KEY = '1';

/** The held buttons, now and as the game last looked. */
export class GameInput {
  inputDevice: InputDevice = 'keyboard';
  /**
   * The buttons held down right now: the keyboard updates it the moment a key goes down or up, so it
   * can change between two polls. `controls` is what the last poll found.
   */
  heldButtons = ButtonSet.none;
  /** The buttons the last poll found held. Both players see the same buttons. */
  controls = ButtonSet.none;

  /** Takes the buttons held right now as `controls`, and gives them. */
  poll(): ButtonSet {
    this.controls = this.heldButtons;

    return this.controls;
  }
}

/** The keys that are buttons, by their place on the keyboard (`KeyboardEvent.code`). */
const CONTROL_KEYS: Readonly<Partial<Record<string, ButtonName>>> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Enter: 'attack',
  Numpad5: 'attack',
};
/** Switches the sound off and on. */
const SOUND_KEY = 'F1';
/** Switches the music off and on. */
const MUSIC_KEY = 'F2';

/** The keys without a character that the game takes; every key that types one is the game's too. */
export const NAMED_KEYS: ReadonlySet<string> = new Set([
  ...Object.keys(CONTROL_KEYS),
  SOUND_KEY,
  MUSIC_KEY,
  'Backspace',
  'Escape',
  'Tab',
]);

/** What the keyboard needs of the game: the held buttons and the sound switches. */
interface GameKeyboardContext {
  readonly input: Pick<GameInput, 'heldButtons'>;
  readonly audio: Pick<ScorePlayer, 'soundEnabled' | 'musicEnabled'>;
}

/** A key can change a held button at once and leaves a press for the next poll. */
export class GameKeyboard {
  private readonly queued: string[] = [];
  constructor(private readonly game: GameKeyboardContext) {}

  /** A key goes down: `code` names its place, `character` is what it types, if anything. */
  press(code: string, character?: string): void {
    const button = CONTROL_KEYS[code];

    if (button !== undefined) {
      this.game.input.heldButtons = this.game.input.heldButtons.with(button);
    }

    this.queued.push(character ?? code);
  }

  release(code: string): void {
    // Both attack keys operate the same button. Either release clears it.
    const button = CONTROL_KEYS[code];

    if (button !== undefined) {
      this.game.input.heldButtons = this.game.input.heldButtons.without(button);
    }
  }

  /** The last key pressed since the previous poll: its character (a letter as a capital), else its name. */
  pollKeys(speaker: { silence(): void }): string | undefined {
    let key: string | undefined;

    for (const pressed of this.queued.splice(0)) {
      if (pressed === SOUND_KEY) {
        this.game.audio.soundEnabled = !this.game.audio.soundEnabled;
        speaker.silence();
      } else if (pressed === MUSIC_KEY) {
        this.game.audio.musicEnabled = !this.game.audio.musicEnabled;
        speaker.silence();
      }

      key = /^[a-z]$/.test(pressed) ? pressed.toUpperCase() : pressed;
    }

    return key;
  }
}
