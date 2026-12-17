import { Screen } from '../rendering/screen.js';
import type { BadstrGame } from '../game.js';
import type { SessionMode } from '../game-session.js';
import { line, type ScreenLine, textWidth } from '../rendering/font.js';
import { SCREEN_COLOURS } from '../rendering/drawing.js';

/** After this many frames without a key the demo starts. */
export const IDLE_FRAMES_BEFORE_DEMO = 160;

/**
 * The title menu's options, top to bottom. An option's number on screen and the key that picks it
 * are its place in this list, so the text and the keys read one list.
 */
const MENU_OPTIONS_IN_ORDER = ['stage', 'players', 'start'] as const;

type MenuOptionName = (typeof MENU_OPTIONS_IN_ORDER)[number];

/** The key that picks a menu option: its number, counted from one. */
function menuKey(option: MenuOptionName): string {
  return String(MENU_OPTIONS_IN_ORDER.indexOf(option) + 1);
}

/** The menu's options are stacked, two rows apart, from row 10, numbered in `MENU_OPTIONS_IN_ORDER`. */
const MENU_OPTIONS = { firstRow: 10, rowStep: 2, keyColumn: 13, labelColumn: 17 } as const;

/** An option is its number and its label. */
function menuOption(name: MenuOptionName, label: string): ScreenLine[] {
  const row = MENU_OPTIONS.firstRow + MENU_OPTIONS_IN_ORDER.indexOf(name) * MENU_OPTIONS.rowStep;

  return [
    line(MENU_OPTIONS.keyColumn, row, menuKey(name)),
    line(MENU_OPTIONS.labelColumn, row, label),
  ];
}

/** Credits list each role, right-aligned to one column, beside its names, which share a second. */
const CREDITS = { firstRow: 19, roleEndColumn: 15, nameColumn: 17 } as const;

function credits(
  roles: readonly (readonly [role: string, names: readonly string[]])[],
): ScreenLine[] {
  let row: number = CREDITS.firstRow;

  return roles.flatMap(([role, names]) => {
    const block = [
      line(CREDITS.roleEndColumn - textWidth(role), row, role),
      ...names.map((name, index) => line(CREDITS.nameColumn, row + index, name)),
    ];

    row += names.length;

    return block;
  });
}

/** The footer fills the bottom rows, each Screen.centred. */
function footer(...texts: string[]): ScreenLine[] {
  const firstRow = Screen.TEXT_GRID.rows - texts.length;

  return texts.map((text, index) => line(Screen.centred(textWidth(text)), firstRow + index, text));
}

/** Where the menu's title starts: one cell left of centre, authored by column. */
const MENU_TITLE = { column: 10, row: 5 } as const;

/** What the menu shows as chosen: the street and the number of players. */
interface MenuChoices {
  readonly street: number;
  readonly players: 1 | 2;
}

/** The menu. "PLAYER" takes an S unless exactly one player is chosen. The menu numbers streets from one. */
export function menu({ street, players }: MenuChoices): ScreenLine[] {
  return [
    // Exception: the title is white where the rest is yellow.
    line(MENU_TITLE.column, MENU_TITLE.row, 'BAD STREET BRAWLER', SCREEN_COLOURS.highlight),
    ...menuOption('stage', `STAGE ${String(street)}`),
    ...menuOption('players', `${String(players)} PLAYER${players === 1 ? '' : 'S'}`),
    ...menuOption('start', 'START'),
    ...credits([
      ['PROGRAM', ['ANDREW DAVIE', 'DAVID PENTECOST']],
      ['ART', ['RUSSEL COMTE']],
    ]),
    ...footer('COPYRIGHT ©1987 BEAM SOFTWARE', 'ALL RIGHTS RESERVED'),
  ];
}

/** The title menu: choose the street and the number of players, or idle into the demo. */
export class TitleMenu {
  /** The street the menu offers to start on. */
  private street = 1;
  /** The number of players the menu offers; the demo interrupts the menu and leaves this as it is. */
  private players: 1 | 2 = 1;
  /** Frames the menu has gone without a key; at `menu.idleFramesBeforeDemo` the demo starts. */
  private idleFrames = 0;

  constructor(private readonly game: BadstrGame) {}

  /**
   * Opens the menu, for the first time or after the demo or a game, and runs it until a choice is
   * made. The session plays the menu's player count again: the demo took it over, and every way out
   * of the demo (a key, the demo player's death, the end of the score table) leads back here.
   * Gives what was chosen: a game of so many players, or the demo once the menu has idled long enough.
   */
  async run(): Promise<SessionMode> {
    this.game.boundary('menu.enter');
    const state = this.game.components;

    state.playGame(this.players);

    state.session.selectStartingStage(this.street);
    state.beginScreen();
    state.hud.showHighScoreLeader();

    for (;;) {
      this.drawMenu();

      while (this.game.pollKey() !== undefined) {
        // Drain buffered keys before accepting the next menu choice.
      }

      this.game.boundary('menu.ready');

      const choice = await this.waitForMenuChoice();

      if (choice !== 'changed') {
        return choice;
      }
    }
  }

  private drawMenu(): void {
    const state = this.game.components;

    this.idleFrames = 0;
    state.screenText.clear();
    state.screenText.show(
      menu({ street: this.street, players: this.players }),
      SCREEN_COLOURS.text,
    );
  }

  /** The keys of the first two options change the street or the player count; true when `key` did. */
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
        state.playGame(this.players);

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

      await this.game.renderFrame();

      this.idleFrames++;

      if (this.idleFrames === IDLE_FRAMES_BEFORE_DEMO) {
        return { kind: 'demo' };
      }
    }
  }
}
