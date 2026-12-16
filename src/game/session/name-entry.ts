import { isTypedNameCharacter } from '../ui/font.js';

/** The key that erases the last typed character. */
const ERASE_KEY = '\b';
/**
 * The keys that end the name early: Enter and the '1' key (the menu's one-player key, which the
 * original's key test also accepts here).
 */
const END_ENTRY_KEYS: ReadonlySet<string> = new Set(['\r', '1']);

/** Characters in a high-score name. */
export const NAME_LENGTH = 3;

/** What a key did to the name: 'edited' changed the letters, 'ignored' changed nothing, 'finished' ends the entry. */
export type KeyResult = 'edited' | 'ignored' | 'finished';

/** A name being typed into the table's row `rank` (its `row` is changed as the keys come): the letters typed, the idle wait and the cursor. */
export class NameEntry {
  /** The letters typed so far: the cursor's cell. */
  letters = 0;
  /** Polls since the last key; the name is taken as typed when they reach the entry's idle limit. */
  idlePolls = 0;
  /** What the blinking cursor shows in its cell. */
  shown: 'underscore' | 'blank' = 'blank';
  constructor(
    readonly rank: number,
    private readonly row: { name: string },
  ) {}

  /** Apply one key: erase, end the entry, or type a character the font accepts (lowercase is not folded). */
  press(key: string): KeyResult {
    if (key === ERASE_KEY) {
      if (this.letters === 0) {
        return 'ignored';
      }

      this.letters--;
      this.row.name = withCharacter(this.row.name, this.letters, ' ');

      return 'edited';
    }

    if (END_ENTRY_KEYS.has(key)) {
      return 'finished';
    }

    if (key.length !== 1 || !isTypedNameCharacter(key)) {
      return 'ignored';
    }

    // A full name takes no more letters, but the key still counts as an edit (the cursor is redrawn).
    if (this.letters < NAME_LENGTH) {
      this.row.name = withCharacter(this.row.name, this.letters, key);
      this.letters++;
    }

    return 'edited';
  }

  /** Mark the end of a short name: '?' when nothing was typed, else a blank. */
  finish(): void {
    if (this.letters < NAME_LENGTH) {
      this.row.name = withCharacter(this.row.name, this.letters, this.letters === 0 ? '?' : ' ');
    }
  }
}

/** `name` with the character at `position` replaced. */
function withCharacter(name: string, position: number, character: string): string {
  return name.slice(0, position) + character + name.slice(position + 1);
}
