import type { AudioSink } from '../audio/index.js';
import type { GameArtwork, TimingProvider } from '../game/index.js';
import type { Renderer } from '../rendering/index.js';

/** The browser page supplies timing, drawing and sound for each run. */
export interface BrowserGame extends TimingProvider {
  readonly renderer: Renderer;
  readonly speaker: AudioSink;
  /** Load the screen font and enable Play. */
  initialize(artwork?: GameArtwork): Promise<void>;
  /** Run until the player quits or the page closes. */
  start(): Promise<void>;
  /** Stop the game and release the page's listeners, font and audio. */
  dispose(): Promise<void>;
}
