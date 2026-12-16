/** What the game asks of a speaker: one tone, or a burst of noise, or silence. */
export interface GameSpeaker {
  playTone(frequencyHz: number): void;
  playNoise(durationMilliseconds: number): void;
  silence(): void;
}
