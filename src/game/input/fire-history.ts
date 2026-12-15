/** How many fire samples a player remembers. */
const FIRE_SAMPLES = 8;

/**
 * The last eight samples of whether a player's Attack button was down, one per poll, newest
 * first. Only the newest is read (a held button counts as fire for the menus and the name entry);
 * the older seven are kept because the original's byte of them is pinned by the tests, which
 * rebuild that byte (`tests/adapters/session-probe.mjs`).
 */
export class FireHistory {
  private readonly samples: boolean[] = Array.from({ length: FIRE_SAMPLES }, () => false);

  /** Whether the newest sample is a pressed button. */
  get isDown(): boolean {
    return this.samples[0] === true;
  }

  /** The samples, newest first. */
  get recent(): readonly boolean[] {
    return this.samples;
  }

  /** Records one poll: the newest sample enters and the oldest leaves. */
  record(fire: boolean): void {
    this.samples.pop();
    this.samples.unshift(fire);
  }

  /** Forgets every sample. */
  clear(): void {
    this.samples.fill(false);
  }
}
