import type { Game, ScreenLine } from '../game/index.js';
import { SCREEN_COLORS } from '../rendering/color.js';
import {
  requiredAt,
  validateBoolean,
  validateInteger,
  validateNumber,
  validateObject,
} from '../utils.js';
import { nowMilliseconds, simulationSteps, STEP_MS } from '../timing.js';
import { menu, type MenuPage } from './menu.js';
import type { Lobby } from './index.js';

/** Time from the first visible menu picture to the demo, in milliseconds. */
export const DEMO_IDLE_MS = 9_000;

const OPENING_IMAGE_MS = 3000;
const DEMO_EXIT_MS = 5556;
// The original menu offers the first three streets and remembers progress only below street eight.
const INITIAL_STREETS = 3;
const FIRST_UNLISTED_INDEX = 7;

const { cyan, text: gold, highlight: white } = SCREEN_COLORS;
const CREDITS: readonly ScreenLine[] = [
  { x: 23, top: 64, align: 'centre', text: 'ORIGINAL GAME', color: gold },
  { x: 23, top: 69, align: 'centre', text: '©1987 BEAM SOFTWARE', width: 43, color: white },
  { x: 23, top: 75, align: 'centre', text: 'PROGRAM', color: cyan },
  { x: 23, top: 80, align: 'centre', text: 'ANDREW DAVIE', color: white },
  { x: 23, top: 85, align: 'centre', text: 'DAVID PENTECOST', color: white },
  { x: 23, top: 90.5, align: 'centre', text: 'ART', color: cyan },
  { x: 23, top: 95, align: 'centre', text: 'RUSSEL COMTE', color: white },
];

/** Keep the menu's choices across sessions, including an interruption by the demo. */
export function lobby(game: Game): Lobby {
  validateObject(game, 'game');

  let streetIndex = 0;
  let players: 1 | 2 = 1;
  let furthest = Math.min(INITIAL_STREETS, game.streets.length) - 1;

  let visible: ReturnType<typeof menu> | undefined;
  let pointer: { row: number; activate: boolean; previous: boolean } | undefined;

  async function navigate(
    paused: boolean,
  ): Promise<'start' | 'demo' | 'resume' | 'leave' | 'quit'> {
    let page: MenuPage = 'main';
    let selected = 0;
    let parent = 0;
    const { audio, keyboard } = game;

    // Holding Attack to leave the demo also starts the highlighted game.
    const startFromDemo = !paused && game.session.isDemo && game.readFire();

    keyboard.releaseAll();
    game.pollKey();

    try {
      while (!game.isStopped()) {
        const card = menu({
          street: streetIndex + 1,
          players,
          sound: audio.soundEnabled,
          music: audio.musicEnabled,
          paused,
          page,
          selected,
        });

        visible = card;
        card.show(game);

        if (!paused && page === 'main') {
          game.boundary('menu.ready');

          if (startFromDemo) {
            return 'start';
          }
        }

        let visibleSince: number | undefined;

        while (!game.isStopped()) {
          if (
            !paused &&
            page === 'main' &&
            visibleSince !== undefined &&
            nowMilliseconds(game.clock) - visibleSince >= DEMO_IDLE_MS
          ) {
            return 'demo';
          }

          const click = pointer;

          pointer = undefined;
          const key = click ? undefined : keyboard.nextKey();

          if (!click && key === undefined) {
            await game.waitFrame();
            visibleSince ??= nowMilliseconds(game.clock);
            continue;
          }

          if (click) {
            if (!click.activate && selected === click.row) {
              continue;
            }

            selected = click.row;

            if (!click.activate) {
              break;
            }
          }

          if (key === 'Escape' || key === '\b' || (page === 'scores' && key === '1')) {
            if (page !== 'main') {
              page = 'main';
              selected = parent;
              break;
            }

            if (paused) {
              return 'resume';
            }

            continue;
          }

          if (key === 'ArrowUp' || key === 'ArrowDown') {
            const count = card.actions.length;

            selected = (selected + (key === 'ArrowUp' ? -1 : 1) + count) % count;
            break;
          }

          const action = click ? requiredAt(card.actions, selected) : card.actionFor(key ?? '');

          switch (action) {
            case undefined:
              continue;
            case 'start':
            case 'resume':
              return action;
            case 'stage': {
              const delta = key === 'ArrowLeft' || click?.previous ? -1 : 1;

              streetIndex = (streetIndex + delta + furthest + 1) % (furthest + 1);
              break;
            }

            case 'players':
              players = players === 1 ? 2 : 1;
              break;
            case 'sound':
              audio.toggleSound();
              break;
            case 'music':
              audio.toggleMusic();
              break;
            case 'scores':
            case 'controls':
            case 'quit':
            case 'leave':
              parent = selected;
              selected = 0;
              page = action === 'quit' || action === 'leave' ? 'confirm' : action;
              break;
            case 'back':
              page = 'main';
              selected = parent;
              break;
            case 'confirm':
              return paused ? 'leave' : 'quit';
          }

          break;
        }
      }

      return 'quit';
    } finally {
      visible = undefined;
      pointer = undefined;
      keyboard.releaseAll();
    }
  }

  const screens: Lobby = {
    point(x, y, activate) {
      validateNumber(x, 'x');
      validateNumber(y, 'y');
      validateBoolean(activate, 'activate');

      const hit = visible?.hit(x, y);

      if (hit === undefined) {
        return false;
      }

      if (!pointer?.activate) {
        pointer = { ...hit, activate };
      }

      return true;
    },
    get furthestStreetIndex() {
      return furthest;
    },
    offerStreet(streetIndex) {
      validateInteger(streetIndex, 'streetIndex', 0, game.streets.length - 1);

      if (streetIndex < FIRST_UNLISTED_INDEX) {
        furthest = Math.max(furthest, streetIndex);
      }
    },
    async open() {
      const { assets } = game;

      await game.showImage(assets.splash, OPENING_IMAGE_MS);

      if (game.isStopped()) {
        return;
      }

      game.startSoundTimer();
      game.audio.playMusic();
      await game.showImage(assets.title, OPENING_IMAGE_MS, CREDITS);

      if (game.isStopped()) {
        return;
      }

      // Only the first menu starts with a fresh one-player panel.
      game.audio.playMusic();
      game.beginScreen();
      game.playfield.stop();
      game.hud.reset();
      game.startSession(game.newGame(1));
    },
    async choose() {
      game.beginScreen();
      game.playfield.stop();
      game.audio.playMusic();
      game.boundary('menu.enter');

      if (players === 1) {
        game.hud.showLeader(game.highScores.leader);
      }

      const action = await navigate(false);

      if (action === 'quit') {
        game.stop();

        return undefined;
      }

      return action === 'demo' ? game.newDemo() : game.newGame(players, streetIndex);
    },
    async pause() {
      return (await navigate(true)) === 'resume' ? 'continue' : 'to-menu';
    },
    async checkDemoExit() {
      const { session } = game;

      if (!session.isDemo) {
        return 'continue';
      }

      if (game.pollKey() !== undefined) {
        return 'to-menu';
      }

      if (session.advanceDemo(STEP_MS)) {
        await screens.finishDemo();

        return 'to-menu';
      }

      return game.readFire() ? 'to-menu' : 'continue';
    },
    async finishDemo() {
      // The demo's points are nobody's. Show the table without ranking them.
      if ((await game.highScores.show()) === 'to-menu') {
        return;
      }

      for (let remaining = simulationSteps(DEMO_EXIT_MS); remaining > 0; remaining--) {
        if ((await game.wait()) === 'to-menu' || game.readFire()) {
          return;
        }
      }
    },
  };

  return screens;
}
