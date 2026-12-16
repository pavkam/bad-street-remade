import { GameBoundary } from '../boundary.js';
import type { BadstrGame } from '../controller.js';
import type { GameComponents } from '../components.js';
import { GameParameters } from '../parameters.js';
import { Ink } from '../rendering/palette.js';
import { SCENE_BACKGROUND_COLOR } from '../rendering/scene/renderer.js';
import { otherInputDevice } from '../input/controls.js';
import { menuKey } from '../ui/menu-options.js';
import type { SessionMode } from '../session/players.js';
import { menu } from '../ui/screen-text.js';

/** What the title menu needs of the game: its polling, drawing and the session components. */
type TitleMenuContext = Pick<
  BadstrGame,
  'boundary' | 'pollKey' | 'readFire' | 'renderFramesFor'
> & {
  readonly components: Pick<GameComponents, 'session' | 'input' | 'renderer' | 'hud'>;
};

/** The title menu: choose the street, the number of players and the controls, or idle into the demo. */
export class TitleMenu {
  /** The street the menu offers to start on. */
  private street = 1;
  /** The number of players the menu offers; the demo interrupts the menu and leaves this as it is. */
  private players: 1 | 2 = 1;
  /** Polls the menu has gone without a key; at `menu.idlePollsBeforeDemo` the demo starts. */
  private idlePolls = 0;

  constructor(private readonly game: TitleMenuContext) {}

  /**
   * Opens the menu, for the first time or after the demo or a game, and runs it until a choice is
   * made. The session plays the menu's player count again: the demo took it over, and every way out
   * of the demo (a key, the demo player's death, the end of the score table) leads back here.
   * Gives what was chosen: a game of so many players, or the demo once the menu has idled long enough.
   */
  async run(): Promise<SessionMode> {
    this.game.boundary(GameBoundary.MenuEnter);
    const state = this.game.components;

    state.session.playGame(this.players);

    state.session.selectStartingStage(this.street);
    state.renderer.beginScreen(SCENE_BACKGROUND_COLOR);
    state.hud.showHighScoreLeader();

    for (;;) {
      this.drawMenu();

      while (this.game.pollKey() !== undefined) {
        // Drain buffered keys before accepting the next menu choice.
      }

      this.game.boundary(GameBoundary.MenuReady);

      const choice = await this.waitForMenuChoice();

      if (choice !== 'changed') {
        return choice;
      }
    }
  }

  private drawMenu(): void {
    const state = this.game.components;

    this.idlePolls = 0;
    state.renderer.clearText();
    // The menu shows a JOYSTICK choice, but the browser game reads the keyboard for both.
    state.renderer.showText(
      menu({ street: this.street, players: this.players, controls: state.input.inputDevice }),
      Ink.yellow,
    );
  }

  /** The keys of the first three options change the street, the player count or the controls; true when `key` did. */
  private changeSetting(key: string): boolean {
    const state = this.game.components;

    switch (key) {
      case menuKey('stage'): {
        let selected = this.street + 1;

        if (selected > state.session.furthestStreetId) {
          selected = 1;
        }

        state.session.selectStartingStage(selected);
        this.street = selected;

        return true;
      }

      case menuKey('players'):
        this.players = this.players === 1 ? 2 : 1;
        state.session.playGame(this.players);

        return true;

      case menuKey('controls'):
        state.input.inputDevice = otherInputDevice(state.input.inputDevice);

        return true;

      default:
        return false;
    }
  }

  /**
   * Poll the menu until a choice is made: 'changed' after a setting was picked (the menu redraws),
   * a game to play, or the demo after the idle time has passed.
   */
  private async waitForMenuChoice(): Promise<SessionMode | 'changed'> {
    for (;;) {
      const fire = this.game.readFire();
      const key = fire ? undefined : this.game.pollKey();

      if (fire || key === menuKey('start')) {
        return { kind: 'players', count: this.players };
      }

      if (key !== undefined && this.changeSetting(key)) {
        return 'changed';
      }

      await this.game.renderFramesFor(GameParameters.menu.pollUpdates);

      this.idlePolls++;

      if (this.idlePolls === GameParameters.menu.idlePollsBeforeDemo) {
        return { kind: 'attract' };
      }
    }
  }
}
