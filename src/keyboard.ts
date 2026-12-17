import type { ScorePlayer } from './audio/score-player.js';
import { type ButtonName, ButtonSet } from './actors/controls.js';

/**
 * The key that gets a player out of what is on the screen: it leaves a stage for the menu, ends a
 * wait (a stage card, the time bonus, the high-score table) and ends the typing of a name. No screen
 * names it.
 */
export const LEAVE_KEY = '1';

/** The held buttons, now and as the game last looked. */
export class GameInput {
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
