import { ControlButton } from '../game-rules.js';
import {
  AsciiCase,
  EXTENDED_KEY_MARKER,
  KEY_BUFFER_CAPACITY,
  KEY_RELEASE_BIT,
  KEYBOARD_RESET_SCAN,
  KeyCharacter,
  SCAN_CODE_MASK,
  SCAN_DIRECTION_RANGE_END,
  ScanCode,
} from './key-codes.js';
import { BYTE_MASK, requiredAt } from '../encoding.js';
import type { GameComponents } from '../components.js';

const MODIFIER_SCANS: ReadonlySet<number> = new Set([
  ScanCode.ControlLeft,
  ScanCode.ShiftLeft,
  ScanCode.ShiftRight,
  ScanCode.AltLeft,
  ScanCode.CapsLock,
]);

export interface GameKey {
  scan: number;
  ascii: number;
}
export interface SpeakerGate {
  silence(): void;
}
export type KeyPollResult =
  | {
      exited: true;
      exitCode: number;
    }
  | {
      exited: false;
      key: number;
    };
export class GameKeyboard {
  private readonly queued: GameKey[] = [];
  constructor(readonly game: GameComponents) {}
  submit(key: GameKey): void {
    this.game.keyboard.keyboardInterruptHandler(key.scan);

    if (
      !(key.scan & KEY_RELEASE_BIT) &&
      !MODIFIER_SCANS.has(key.scan) &&
      this.queued.length < KEY_BUFFER_CAPACITY
    ) {
      this.queued.push({ scan: key.scan & BYTE_MASK, ascii: key.ascii & BYTE_MASK });
    }
  }

  read(): GameKey | undefined {
    return this.queued.shift();
  }

  get pending(): number {
    return this.queued.length;
  }

  readActiveLowControls(): number {
    return this.game.input.activeLowControls;
  }

  /** Scan mappings remain original data; make/break input updates ordinary control state. */
  keyboardInterruptHandler(inputScan: number): void {
    let scan = inputScan;

    scan &= BYTE_MASK;

    if (scan === KEYBOARD_RESET_SCAN) {
      this.game.input.activeLowControls = ControlButton.All & BYTE_MASK;

      return;
    }

    this.game.input.lastKeyboardScan = scan & BYTE_MASK;
    const key = scan & SCAN_CODE_MASK;

    for (let mapping = this.game.definitions.keys.length - 1; mapping >= 0; mapping--) {
      const entry = requiredAt(this.game.definitions.keys, mapping);

      if (entry.scan !== key) {
        continue;
      }

      const mask = entry.mask;

      this.game.input.activeLowControls =
        (scan & KEY_RELEASE_BIT
          ? this.game.input.activeLowControls | mask
          : this.game.input.activeLowControls & ~mask) & BYTE_MASK;
      break;
    }
  }

  pollKeysAndHotkeys(keyboard: GameKeyboard, speaker: SpeakerGate): KeyPollResult {
    let result = 0;
    let next: GameKey | undefined;

    while ((next = keyboard.read()) !== undefined) {
      let ascii = next.ascii;

      if (ascii !== 0) {
        if (ascii >= AsciiCase.LowerA && ascii <= AsciiCase.LowerZ) {
          ascii -= AsciiCase.UppercaseOffset;
        }

        if (ascii === KeyCharacter.Exit) {
          return { exited: true, exitCode: BYTE_MASK };
        }

        result = ascii;
      } else {
        if (next.scan === ScanCode.F1) {
          this.game.audio.soundEnabled = ~this.game.audio.soundEnabled & BYTE_MASK;
          speaker.silence();
        }

        if (next.scan === ScanCode.F2) {
          this.game.audio.musicEnabled = ~this.game.audio.musicEnabled & BYTE_MASK;
          speaker.silence();
        }

        result = next.scan | EXTENDED_KEY_MARKER;
      }
    }

    if (
      result >= KeyCharacter.Stage &&
      result <= KeyCharacter.Start &&
      this.game.input.lastKeyboardScan >= ScanCode.ArrowLeft &&
      this.game.input.lastKeyboardScan <= SCAN_DIRECTION_RANGE_END
    ) {
      result = 0;
    }

    return { exited: false, key: result };
  }
}
