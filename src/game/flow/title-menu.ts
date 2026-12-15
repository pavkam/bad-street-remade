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
  'boundary' | 'invalidateTiles' | 'pollKey' | 'readFire' | 'renderFrame'
> & {
  readonly components: Pick<
    GameComponents,
    'session' | 'input' | 'timing' | 'scenes' | 'renderer' | 'hud'
  >;
};

/** The title menu: choose the street, the number of players and the controls, or idle into the demo. */
export class TitleMenu {
  constructor(private readonly game: TitleMenuContext) {}

  async run(): Promise<void> {
    this.game.boundary(GameBoundary.MenuEnter);
    const state = this.game.components;

    if (state.session.mode.kind === 'attract') {
      state.session.playerCount = state.session.savedPlayerCountBeforeDemo;
    }

    state.session.alternate.streetId = 0;
    state.session.active.hasPassedStage = false;
    state.session.alternate.hasPassedStage = false;
    state.session.active.completion = STAGE_HELD;
    state.session.alternate.completion = STAGE_HELD;
    state.session.selectStartingStage(state.session.menuStreet);
    state.scenes.prepareStageBackdrop(this.game.invalidateTiles);
    state.hud.drawHighScoreLeader(this.game.invalidateTiles);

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

    state.session.attractCountdown = 0;
    state.session.menuPlayers = state.session.playerCount;
    drawScreenText(state, screenText.menu, this.game.invalidateTiles);
    drawScreenText(
      state,
      // The JOYSTICK choice is the original's menu; the browser game reads the keyboard for both.
      state.input.inputDevice === 'keyboard'
        ? screenText.keyboardControls
        : screenText.joystickControls,
      this.game.invalidateTiles,
    );
  }

  /** The keys of the first three options change the street, the player count or the controls; true when `key` did. */
  private changeSetting(key: string): boolean {
    const state = this.game.components;

    switch (key) {
      case menuKey('stage'): {
        let selected = state.session.menuStreet + 1;

        if (selected === state.session.furthestStreetId) {
          selected = 0;
        }

        state.session.selectStartingStage(selected);
        state.session.menuStreet = selected;

        return true;
      }

      case menuKey('players'):
        state.session.playerCount = state.session.playerCount === 1 ? 2 : 1;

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
      state.timing.waitCountdown = GameParameters.menu.pollUpdates;
      const fire = this.game.readFire();
      const key = fire ? undefined : this.game.pollKey();

      if (fire || key === menuKey('start')) {
        return 'start';
      }

      if (key !== undefined && this.changeSetting(key)) {
        return 'changed';
      }

      do {
        await this.game.renderFrame();
      } while (state.timing.waitCountdown !== 0);

      state.session.attractCountdown++;

      if (state.session.attractCountdown === GameParameters.menu.idlePollsBeforeDemo) {
        state.session.savedPlayerCountBeforeDemo = state.session.playerCount;
        state.session.playerCount = 0;
        state.session.active.streetId = 0;
        state.session.attractCountdown = GameParameters.attractDemo.durationPolls;

        return 'demo';
      }
    }
  }
}
