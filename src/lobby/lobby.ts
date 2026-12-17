import type { Game } from '../game.js';
import { GameParameters } from '../parameters.js';
import type { Bitmap } from '../rendering/drawing.js';
import type { SessionMode } from '../game-session.js';
import { TitleMenu } from './menu.js';

/** The splash picture stays up this many seconds, or until a key. */
const SPLASH_SECONDS = 3;
/** The title picture stays up this many seconds before the menu, or until a key. */
const TITLE_SECONDS = 3;

/** What is on the screen before a game: the opening pictures once, then the menu between games. */
export class Lobby {
  readonly menu: TitleMenu;

  constructor(private readonly game: Game) {
    this.menu = new TitleMenu(game);
  }

  /** The publisher's splash, the title picture with its music, and what the first menu stands under. */
  async open(): Promise<void> {
    const { assets } = this.game;

    await this.showPicture(assets.splash, SPLASH_SECONDS);
    this.game.startSoundTimer();
    this.game.audio.playTrack();
    await this.showPicture(assets.title, TITLE_SECONDS);
    this.game.audio.playTrack();
    this.prepareFirstMenu();
  }

  /** Shows the menu; gives what was chosen there: a game for one or two players, or the demo. */
  async choose(): Promise<SessionMode> {
    const { demo } = this.game;

    this.game.response.clear();
    this.game.beginScreen();
    this.game.response.holdStreetEdge();
    this.game.hud.clock.resetFlash();
    this.game.audio.playTrack();
    const choice = await this.menu.run();

    if (choice.kind === 'demo') {
      demo.begin();
    }

    return choice;
  }

  /** Shows a picture for so many seconds, or until a key. */
  private async showPicture(picture: Bitmap, seconds: number): Promise<void> {
    this.game.host.present(picture);

    for (let left = seconds * GameParameters.clock.framesPerSecond; left > 0; left--) {
      await this.game.waitTick();

      if (this.game.pollKey() !== undefined) {
        return;
      }
    }
  }

  /**
   * The first menu stands under the status panel of a new game for one player: full lives, no points,
   * the best score. Every later menu has the panel the game or the demo before it left.
   */
  private prepareFirstMenu(): void {
    this.game.beginScreen();
    this.game.response.holdStreetEdge();
    this.game.hud.reset();
    this.game.session.offerOpeningStreets();
    this.game.startGame({ kind: 'players', count: 1 });
  }
}
