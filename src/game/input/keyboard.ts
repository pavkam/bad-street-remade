import { ControlButton } from '../game-rules.js';
import { BYTE_MASK } from '../encoding.js';
import type { GameComponents } from '../components.js';
import type { GameKey } from './key-codes.js';

const KEY_BUFFER_CAPACITY = 15;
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
const CONTROL_BUTTONS: Partial<Record<GameKey, number>> = {
  ArrowUp: ControlButton.Up,
  ArrowDown: ControlButton.Down,
  ArrowLeft: ControlButton.Left,
  ArrowRight: ControlButton.Right,
  Enter: ControlButton.Attack,
  Numpad5: ControlButton.Attack,
};
const SUPPRESS_MENU_NUMBERS: ReadonlySet<GameKey> = new Set([
  'ArrowLeft',
  'Numpad5',
  'ArrowRight',
  'ArrowDown',
]);

export type KeyPollResult =
  { exited: true; exitCode: number } | { exited: false; key: string | undefined };

/** A key can change a held control immediately and leave a separate buffered menu press. */
export class GameKeyboard {
  private readonly queued: string[] = [];
  lastChange: { key: GameKey; pressed: boolean } | undefined;
  constructor(readonly game: GameComponents) {}

  press(key: GameKey, character?: string): void {
    this.lastChange = { key, pressed: true };
    this.game.input.activeLowControls &= ~(CONTROL_BUTTONS[key] ?? 0);

    if (!MODIFIERS.has(key) && this.queued.length < KEY_BUFFER_CAPACITY) {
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
    this.game.input.activeLowControls |= CONTROL_BUTTONS[key] ?? 0;
  }

  get pending(): number {
    return this.queued.length;
  }

  readActiveLowControls(): number {
    return this.game.input.activeLowControls;
  }

  pollKeysAndHotkeys(speaker: { silence(): void }): KeyPollResult {
    let key: string | undefined;
    let next: string | undefined;

    while ((next = this.queued.shift()) !== undefined) {
      if (next === EXIT_CHARACTER) {
        return { exited: true, exitCode: BYTE_MASK };
      }

      if (next === 'F1') {
        this.game.audio.soundEnabled = ~this.game.audio.soundEnabled & BYTE_MASK;
        speaker.silence();
      } else if (next === 'F2') {
        this.game.audio.musicEnabled = ~this.game.audio.musicEnabled & BYTE_MASK;
        speaker.silence();
      }

      key = /^[a-z]$/.test(next) ? next.toUpperCase() : next;
    }

    if (
      key &&
      /^[1-4]$/.test(key) &&
      this.lastChange?.pressed &&
      SUPPRESS_MENU_NUMBERS.has(this.lastChange.key)
    ) {
      key = undefined;
    }

    return { exited: false, key };
  }
}
