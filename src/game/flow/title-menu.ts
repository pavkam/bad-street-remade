import type { BadstrGame } from '../controller.js';
import { STAGE_HELD_COUNTDOWN } from '../session/stage-completion.js';
import { drawScreenText } from '../rendering/tiles.js';
import { hudInk, hudLayout } from '../../data/hud-layout.js';
import { otherInputDevice } from '../input/controls.js';
import { screenText } from '../../data/screen-text.js';

/** Scene updates between menu polls. */
const MENU_POLL_UPDATES = 3;
/** Menu polls (three updates each) without a key before the attract demo starts. */
const MENU_IDLE_ROUNDS_BEFORE_DEMO = 160;

/** The title menu: choose the street, the number of players and the controls, or idle into the demo. */
export class TitleMenu {
  constructor(private readonly game: BadstrGame) {}

  async run(): Promise<void> {
    this.game.boundary('menu.enter');
    const state = this.game.components;

    if (state.session.mode.kind === 'attract') {
      state.session.playerCount = state.session.savedPlayerCountBeforeDemo;
    }

    state.session.alternate.streetId = 0;
    state.session.active.passedStageDigit = undefined;
    state.session.alternate.passedStageDigit = undefined;
    state.session.active.completionCountdown = STAGE_HELD_COUNTDOWN;
    state.session.alternate.completionCountdown = STAGE_HELD_COUNTDOWN;
    state.session.selectStartingStage(state.session.menuStreet);
    state.scenes.prepareStageBackdrop(this.game.invalidateTiles);
    state.hud.drawHighScoreLeader(this.game.invalidateTiles);

    state.renderer.overlayTiles.fill(
      hudInk.blank,
      hudLayout.menuBlankInkRows.from,
      hudLayout.menuBlankInkRows.to,
    );

    for (;;) {
      this.drawMenu();

      while (this.game.pollKey() !== undefined) {
        // Drain buffered keys before accepting the next menu choice.
      }

      this.game.boundary('menu.ready');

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
      state.input.inputDevice === 'keyboard'
        ? screenText.keyboardControls
        : screenText.joystickControls,
      this.game.invalidateTiles,
    );
  }

  /** Keys 1 to 3 change the street, the player count or the controls; true when `key` did. */
  private changeSetting(key: string): boolean {
    const state = this.game.components;

    switch (key) {
      case '1': {
        let selected = state.session.menuStreet + 1;

        if (selected === state.session.furthestStreetId) {
          selected = 0;
        }

        state.session.selectStartingStage(selected);
        state.session.menuStreet = selected;

        return true;
      }

      case '2':
        state.session.playerCount = state.session.playerCount === 1 ? 2 : 1;

        return true;

      case '3':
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
      state.timing.waitCountdown = MENU_POLL_UPDATES;
      const fire = this.game.readFire();
      const key = fire ? undefined : this.game.pollKey();

      if (fire || key === '4') {
        return 'start';
      }

      if (key !== undefined && this.changeSetting(key)) {
        return 'changed';
      }

      do {
        await this.game.renderFrame();
      } while (state.timing.waitCountdown !== 0);

      state.session.attractCountdown++;

      if (state.session.attractCountdown === MENU_IDLE_ROUNDS_BEFORE_DEMO) {
        state.session.savedPlayerCountBeforeDemo = state.session.playerCount;
        state.session.playerCount = 0;
        state.session.active.streetId = 0;

        return 'demo';
      }
    }
  }
}
