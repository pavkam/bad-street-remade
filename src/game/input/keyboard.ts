import type { ButtonName, ButtonSet } from './control-button.js';
import type { ScorePlayer } from '../audio/score-player.js';
import type { GameInput } from './controls.js';
import type { GameKey } from './key-codes.js';
import { isMenuKey } from '../ui/menu-options.js';

/** Presses kept until the game next looks at its keys: the original's key buffer holds fifteen, and later presses are dropped. */
const MAX_QUEUED_PRESSES = 15;
const LAST_MENU_CHARACTER = 255;
const EXIT_CHARACTER = '\x18';
const MODIFIERS: ReadonlySet<GameKey> = new Set([
  'ControlLeft',
  'ControlRight',
  'ShiftLeft',
  'ShiftRight',
  'AltLeft',
  'AltRight',
  'CapsLock',
]);
const CONTROL_BUTTONS: Partial<Record<GameKey, ButtonName>> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Enter: 'attack',
  Numpad5: 'attack',
};
const SUPPRESS_MENU_NUMBERS: ReadonlySet<GameKey> = new Set([
  'ArrowLeft',
  'Numpad5',
  'ArrowRight',
  'ArrowDown',
]);

/** A poll either finds the exit key (Ctrl+X) or the last key pressed since the previous poll. */
export type KeyPollResult = { exited: true } | { exited: false; key: string | undefined };

/** What the keyboard needs of the game: the held buttons and the sound switches. */
export interface GameKeyboardContext {
  readonly input: Pick<GameInput, 'heldButtons'>;
  readonly audio: Pick<ScorePlayer, 'soundEnabled' | 'musicEnabled'>;
}

/** A key can change a held control immediately and leave a separate buffered menu press. */
export class GameKeyboard {
  private readonly queued: string[] = [];
  private lastChange: { key: GameKey; pressed: boolean } | undefined;
  constructor(private readonly game: GameKeyboardContext) {}

  press(key: GameKey, character?: string): void {
    this.lastChange = { key, pressed: true };
    const button = CONTROL_BUTTONS[key];

    if (button !== undefined) {
      this.game.input.heldButtons = this.game.input.heldButtons.with(button);
    }

    if (!MODIFIERS.has(key) && this.queued.length < MAX_QUEUED_PRESSES) {
      // Non-character keys still wake the game. F1 and F2 only toggle in that form.
      const isMenuCharacter =
        character?.length === 1 &&
        character !== '\0' &&
        character.charCodeAt(0) <= LAST_MENU_CHARACTER;

      this.queued.push(isMenuCharacter ? character : key);
    }
  }

  release(key: GameKey): void {
    this.lastChange = { key, pressed: false };
    // Both attack keys operate the same button. Either release clears it.
    const button = CONTROL_BUTTONS[key];

    if (button !== undefined) {
      this.game.input.heldButtons = this.game.input.heldButtons.without(button);
    }
  }

  readHeldButtons(): ButtonSet {
    return this.game.input.heldButtons;
  }

  pollKeys(speaker: { silence(): void }): KeyPollResult {
    let key: string | undefined;
    let next: string | undefined;

    while ((next = this.queued.shift()) !== undefined) {
      if (next === EXIT_CHARACTER) {
        return { exited: true };
      }

      if (next === 'F1') {
        this.game.audio.soundEnabled = !this.game.audio.soundEnabled;
        speaker.silence();
      } else if (next === 'F2') {
        this.game.audio.musicEnabled = !this.game.audio.musicEnabled;
        speaker.silence();
      }

      key = /^[a-z]$/.test(next) ? next.toUpperCase() : next;
    }

    if (
      key &&
      isMenuKey(key) &&
      this.lastChange?.pressed &&
      SUPPRESS_MENU_NUMBERS.has(this.lastChange.key)
    ) {
      key = undefined;
    }

    return { exited: false, key };
  }
}
