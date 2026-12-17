import { LEAVE_KEY } from '../parameters.js';
import { isTypedNameCharacter } from '../artwork/font-tiles.js';

/** The key that erases the last typed character. */
const ERASE_KEY = '\b';
/** The keys that end the text early: Enter and the key that leaves any screen. */
const END_KEYS: ReadonlySet<string> = new Set(['\r', LEAVE_KEY]);

/** What a key did to the text: 'edited' changed the letters, 'ignored' changed nothing, 'finished' ends the entry. */
export type KeyResult = 'edited' | 'ignored' | 'finished';

/**
 * A line of text of a fixed length typed from the keyboard, one character at a time, with a cursor
 * in the next free cell and a wait that runs out when no key comes.
 */
export class TextField {
  /** The text so far, always `length` characters, the untyped cells blank. */
  text: string;
  /** The letters typed so far: the cursor's cell. */
  letters = 0;
  /** Polls since the last key; the wait is over when they reach the idle limit. */
  idlePolls = 0;

  constructor(
    private readonly length: number,
    private readonly idleLimit: number,
  ) {
    this.text = ' '.repeat(length);
  }

  /** Counts one more poll without a key; whether that was the last the field waits. */
  waitedOut(): boolean {
    return ++this.idlePolls === this.idleLimit;
  }

  /** A key came: the wait starts again. */
  keyCame(): void {
    this.idlePolls = 0;
  }

  /** Apply one key: erase, end the entry, or type a character the font accepts (lowercase is not folded). */
  press(key: string): KeyResult {
    if (key === ERASE_KEY) {
      if (this.letters === 0) {
        return 'ignored';
      }

      this.letters--;
      this.text = withCharacter(this.text, this.letters, ' ');

      return 'edited';
    }

    if (END_KEYS.has(key)) {
      return 'finished';
    }

    if (key.length !== 1 || !isTypedNameCharacter(key)) {
      return 'ignored';
    }

    // A full field takes no more letters, but the key still counts as an edit (the cursor is redrawn).
    if (this.letters < this.length) {
      this.text = withCharacter(this.text, this.letters, key);
      this.letters++;
    }

    return 'edited';
  }

  /** The end of a short text: `ifEmpty` when nothing was typed, else a blank in the next cell. */
  finish(ifEmpty: string): void {
    if (this.letters < this.length) {
      this.text = withCharacter(this.text, this.letters, this.letters === 0 ? ifEmpty : ' ');
    }
  }

  /** The text as it shows: the cursor cell is an underscore or a blank (its own character is not shown). */
  shown(underscore: boolean): string {
    if (this.letters >= this.length) {
      return this.text;
    }

    return withCharacter(this.text, this.letters, underscore ? '_' : ' ');
  }
}

/** `text` with the character at `position` replaced. */
function withCharacter(text: string, position: number, character: string): string {
  return text.slice(0, position) + character + text.slice(position + 1);
}
