import type { BadstrGame } from '../game.js';
import { GameParameters } from '../parameters.js';
import type { Bitmap } from '../rendering/drawing.js';
import type { SessionMode } from '../player-state.js';
import { TitleMenu } from './menu.js';

/** The splash picture stays up this many seconds, or until a key. */
const SPLASH_SECONDS = 3;
/** The title picture stays up this many seconds before the menu, or until a key. */
const TITLE_SECONDS = 3;

/** What is on the screen before a game: the opening pictures once, then the menu between games. */
export class Lobby {
  readonly menu: TitleMenu;

  constructor(private readonly game: BadstrGame) {
    this.menu = new TitleMenu(game);
  }

  /** The publisher's splash, the title picture with its music, and what the first menu stands under. */
  async open(): Promise<void> {
    const { assets, components } = this.game;

    await this.showPicture(assets.splash, SPLASH_SECONDS);
    this.game.startSoundTimer();
    components.audio.playMusic();
    await this.showPicture(assets.title, TITLE_SECONDS);
    components.audio.playMusic();
    this.prepareFirstMenu();
  }

  /** Shows the menu; gives what was chosen there: a game for one or two players, or the demo. */
  async choose(): Promise<SessionMode> {
    const { components, demo } = this.game;

    components.response.clear();
    components.beginScreen();
    components.response.holdStreetEdge();
    components.hud.clock.resetFlash();
    components.audio.playMusic();
    const choice = await this.menu.run();

    if (choice.kind === 'demo') {
      demo.begin();
    }

    return choice;
  }

  /** Shows a picture for so many seconds, or until a key. */
  private async showPicture(picture: Bitmap, seconds: number): Promise<void> {
    this.game.environment.present(picture);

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
    const { components } = this.game;

    components.beginScreen();
    components.response.holdStreetEdge();
    components.hud.reset();
    components.session.offerOpeningStreets();
    components.startGame({ kind: 'players', count: 1 });
  }
}
