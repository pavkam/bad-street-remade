import type { Game } from '../game/index.js';
import type { Session } from '../session/index.js';
import { SCREEN_COLOURS } from '../rendering/colour.js';
import { type ScreenLine, TEXT_HEIGHT } from './text-screen.js';

/** After this many frames without a key the demo starts. */
export const IDLE_FRAMES_BEFORE_DEMO = 160;

/**
 * The streets the menu offers: streets 1 to 3 at first, then each street a game reached, but only below
 * street 8, so streets from there on never extend the menu.
 */
const REMEMBERED_STREETS = { offeredAtStart: 3, trackedBelow: 8 } as const;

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

/** Where the options stand, in percents of the screen: one under the other, numbered in `MENU_OPTIONS_IN_ORDER`. */
const MENU_OPTIONS = { top: 40, step: 8, keys: 32.5, labels: 42.5 } as const;

/** An option is its number and its label. */
function menuOption(name: MenuOptionName, label: string): ScreenLine[] {
  const top = MENU_OPTIONS.top + MENU_OPTIONS_IN_ORDER.indexOf(name) * MENU_OPTIONS.step;

  return [
    { x: MENU_OPTIONS.keys, top, text: menuKey(name) },
    { x: MENU_OPTIONS.labels, top, text: label },
  ];
}

/** The credits, in percents of the screen: a role ends at one place, the names beside it begin at another. */
const CREDITS = { top: 76, rolesEnd: 37.5, names: 42.5 } as const;

function credits(
  roles: readonly (readonly [role: string, names: readonly string[]])[],
): ScreenLine[] {
  let top: number = CREDITS.top;

  return roles.flatMap(([role, names]) => {
    const block: ScreenLine[] = [
      { x: CREDITS.rolesEnd, top, text: role, align: 'right' },
      ...names.map((text, index) => ({ x: CREDITS.names, top: top + index * TEXT_HEIGHT, text })),
    ];

    top += names.length * TEXT_HEIGHT;

    return block;
  });
}

/** What the menu shows as chosen: the street and the number of players. */
interface MenuChoices {
  readonly street: number;
  readonly players: 1 | 2;
}

/** The menu. "PLAYER" takes an S unless exactly one player is chosen. The menu numbers streets from one. */
export function menu({ street, players }: MenuChoices): ScreenLine[] {
  return [
    // Exception: the title is white where the rest is yellow.
    { x: 25, top: 20, text: 'BAD STREET BRAWLER', colour: SCREEN_COLOURS.highlight },
    ...menuOption('stage', `STAGE ${String(street)}`),
    ...menuOption('players', `${String(players)} PLAYER${players === 1 ? '' : 'S'}`),
    ...menuOption('start', 'START'),
    ...credits([
      ['PROGRAM', ['ANDREW DAVIE', 'DAVID PENTECOST']],
      ['ART', ['RUSSEL COMTE']],
    ]),
    { x: 12.5, top: 92, text: 'COPYRIGHT © 1987 BEAM SOFTWARE' },
    { x: 50, top: 96, text: 'ALL RIGHTS RESERVED', align: 'centre' },
  ];
}

/** The title menu: choose the street and the number of players, or idle into the demo. */
export class TitleMenu {
  /** The street the menu offers to start on. */
  private street = 1;
  /** The number of players the menu offers; the demo interrupts the menu and leaves this as it is. */
  private players: 1 | 2 = 1;
  /** The last street the menu offers: how far any game has come, as far as it is remembered. */
  private furthestStreetId: number = REMEMBERED_STREETS.offeredAtStart;
  /** Frames the menu has gone without a key; at `menu.idleFramesBeforeDemo` the demo starts. */
  private idleFrames = 0;

  constructor(private readonly game: Game) {}

  /** A game has reached this street: the menu offers it from now on, if it remembers streets that far. */
  offerStreet(streetId: number): void {
    if (streetId < REMEMBERED_STREETS.trackedBelow) {
      this.furthestStreetId = Math.max(this.furthestStreetId, streetId);
    }
  }

  /**
   * Opens the menu, for the first time or after the demo or a game, and runs it until a choice is
   * made. Gives the session that was chosen: a game of so many players, or the demo once the menu has
   * idled long enough. Stopping in the menu returns no session.
   */
  async run(): Promise<Session | undefined> {
    this.game.boundary('menu.enter');
    const state = this.game;

    state.beginScreen();

    if (this.players === 1) {
      state.hud.showLeader(state.highScores.leader);
    }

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
    const state = this.game;

    this.idleFrames = 0;
    state.screenText.clear();
    state.screenText.show(menu({ street: this.street, players: this.players }));
  }

  /** The keys of the first two options change the street or the player count; true when `key` did. */
  private changeSetting(key: string): boolean {
    switch (key) {
      case menuKey('stage'):
        this.street = this.street < this.furthestStreetId ? this.street + 1 : 1;

        return true;

      case menuKey('players'):
        this.players = this.players === 1 ? 2 : 1;

        return true;

      default:
        return false;
    }
  }

  /**
   * Poll the menu until a choice is made: 'changed' after a setting was picked (the menu redraws),
   * a game to play, or the demo after the idle time has passed.
   */
  private async waitForMenuChoice(): Promise<Session | 'changed' | undefined> {
    while (!this.game.isStopped()) {
      if (this.idleFrames === IDLE_FRAMES_BEFORE_DEMO) {
        return this.game.newDemo();
      }

      const fire = this.game.readFire();
      const key = fire ? undefined : this.game.pollKey();

      if (fire || key === menuKey('start')) {
        return this.game.newGame(this.players, this.street);
      }

      if (key !== undefined && this.changeSetting(key)) {
        return 'changed';
      }

      await this.game.renderFrame();

      this.idleFrames++;
    }

    return undefined;
  }
}
