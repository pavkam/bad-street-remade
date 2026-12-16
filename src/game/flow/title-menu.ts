import { GameBoundary } from '../boundary.js';
import type { BadstrGame } from '../controller.js';
import type { GameComponents } from '../components.js';
import { GameParameters } from '../parameters.js';
import { STAGE_HELD } from '../session/stage-completion.js';
import { drawScreenText } from '../rendering/tiles.js';
import { otherInputDevice } from '../input/controls.js';
import { menuKey } from '../ui/menu-options.js';
import { screenText } from '../ui/screen-text.js';

/** What the title menu needs of the game: its polling, drawing and the session components. */
export type TitleMenuContext = Pick<
  BadstrGame,
  'boundary' | 'pollKey' | 'readFire' | 'renderFramesFor' | 'attract'
> & {
  readonly components: Pick<
    GameComponents,
    'session' | 'input' | 'scenes' | 'renderer' | 'hud' | 'labels' | 'invalidateTiles'
  >;
};

/** The title menu: choose the street, the number of players and the controls, or idle into the demo. */
export class TitleMenu {
  /** The street the menu offers to start on, counted from zero. */
  private street = 0;
  /** The number of players the menu offers; the demo interrupts the menu and leaves this as it is. */
  private players: 1 | 2 = 1;
  /** Polls the menu has gone without a key; at `menu.idlePollsBeforeDemo` the demo starts. */
  private idlePolls = 0;

  constructor(private readonly game: TitleMenuContext) {}

  /**
   * Opens the menu, for the first time or after the demo or a game, and runs it until a choice is
   * made. The session plays the menu's player count again: the demo took it over, and every way out
   * of the demo (a key, the demo player's death, the end of the score table) leads back here.
   */
  async run(): Promise<void> {
    this.game.boundary(GameBoundary.MenuEnter);
    const state = this.game.components;

    state.session.playGame(this.players);

    state.session.alternate.streetId = 0;
    state.session.active.hasPassedStage = false;
    state.session.alternate.hasPassedStage = false;
    state.session.active.completion = STAGE_HELD;
    state.session.alternate.completion = STAGE_HELD;
    state.session.selectStartingStage(this.street);
    state.scenes.prepareStageBackdrop();
    state.hud.drawHighScoreLeader();

    state.hud.view.blankMenuTitleInk();

    for (;;) {
      this.drawMenu();

      while (this.game.pollKey() !== undefined) {
        // Drain buffered keys before accepting the next menu choice.
      }

      this.game.boundary(GameBoundary.MenuReady);

      if ((await this.waitForMenuChoice()) !== 'changed') {
        return;
      }
    }
  }

  private drawMenu(): void {
    const state = this.game.components;

    this.idlePolls = 0;
    state.labels.menuStreet = this.street;
    state.labels.menuPlayers = this.players;
    drawScreenText(state, screenText.menu);
    drawScreenText(
      state,
      // The menu shows a JOYSTICK choice, but the browser game reads the keyboard for both.
      state.input.inputDevice === 'keyboard'
        ? screenText.keyboardControls
        : screenText.joystickControls,
    );
  }

  /** The keys of the first three options change the street, the player count or the controls; true when `key` did. */
  private changeSetting(key: string): boolean {
    const state = this.game.components;

    switch (key) {
      case menuKey('stage'): {
        let selected = this.street + 1;

        if (selected === state.session.furthestStreetId) {
          selected = 0;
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
   * 'start' to play, or 'demo' after the idle time has passed.
   */
  private async waitForMenuChoice(): Promise<'changed' | 'start' | 'demo'> {
    const state = this.game.components;

    for (;;) {
      const fire = this.game.readFire();
      const key = fire ? undefined : this.game.pollKey();

      if (fire || key === menuKey('start')) {
        return 'start';
      }

      if (key !== undefined && this.changeSetting(key)) {
        return 'changed';
      }

      await this.game.renderFramesFor(GameParameters.menu.pollUpdates);

      this.idlePolls++;

      if (this.idlePolls === GameParameters.menu.idlePollsBeforeDemo) {
        state.session.enterDemo();
        this.game.attract.begin();

        return 'demo';
      }
    }
  }
}
