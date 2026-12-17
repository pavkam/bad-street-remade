import type { SoundSystem } from '../audio/index.js';
import type { Keyboard } from '../keyboard/index.js';
import { MUSIC_KEY, SOUND_KEY } from './keys.js';

/** Takes the keys a person presses, and works the two that switch the sound whatever is on the screen. */
export class KeyReader {
  constructor(
    private readonly keyboard: () => Keyboard,
    private readonly audio: Pick<SoundSystem, 'toggleSound' | 'toggleMusic'>,
  ) {}

  /** The last key pressed since it was asked before, if any. The sound and music keys work even when another key followed. */
  takeLast(): string | undefined {
    const keyboard = this.keyboard();
    let last: string | undefined;

    for (let key = keyboard.nextKey(); key !== undefined; key = keyboard.nextKey()) {
      this.switchSound(key);
      last = key;
    }

    return last;
  }

  /** Whether the attack button is held. */
  attackHeld(): boolean {
    return this.keyboard().heldButtons().has('attack');
  }

  /** The sound key and the music key switch theirs off and on. */
  private switchSound(key: string): void {
    if (key === SOUND_KEY) {
      this.audio.toggleSound();
    } else if (key === MUSIC_KEY) {
      this.audio.toggleMusic();
    }
  }
}
