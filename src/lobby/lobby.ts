import type { Game, ScreenLine } from '../game/index.js';
import { SCREEN_COLORS } from '../rendering/color.js';
import { validateInteger, validateObject } from '../utils.js';
import { nowMilliseconds, simulationSteps, STEP_MS } from '../timing.js';
import type { Lobby } from './index.js';

/** Time from the first visible menu picture to the demo, in milliseconds. */
export const DEMO_IDLE_MS = 9_000;

const OPENING_IMAGE_MS = 3000;
const DEMO_EXIT_MS = 5556;
// The original menu offers the first three streets and remembers progress only below street eight.
const INITIAL_STREETS = 3;
const FIRST_UNLISTED_INDEX = 7;
const STAGE_KEY = '1';
const PLAYERS_KEY = '2';
const START_KEY = '3';
const SCORES_KEY = '4';

const { cyan, text: gold, highlight: white, ink } = SCREEN_COLORS;
const CREDITS: readonly ScreenLine[] = [
  { x: 23, top: 64, align: 'centre', text: 'ORIGINAL GAME', color: gold },
  { x: 23, top: 69, align: 'centre', text: '©1987 BEAM SOFTWARE', width: 43, color: white },
  { x: 23, top: 75, align: 'centre', text: 'PROGRAM', color: cyan },
  { x: 23, top: 80, align: 'centre', text: 'ANDREW DAVIE', color: white },
  { x: 23, top: 85, align: 'centre', text: 'DAVID PENTECOST', color: white },
  { x: 23, top: 90.5, align: 'centre', text: 'ART', color: cyan },
  { x: 23, top: 95, align: 'centre', text: 'RUSSEL COMTE', color: white },
];
const MENU_ROWS = [
  { key: STAGE_KEY, top: 65 },
  { key: PLAYERS_KEY, top: 74 },
  { key: START_KEY, top: 83 },
  { key: SCORES_KEY, top: 92 },
] as const;
const KEY_PADDING = 1.5;

/** The title menu, including the choices currently offered to the player. */
export function menu(choices: { street: number; players: 1 | 2 }): ScreenLine[] {
  validateObject(choices, 'choices');

  const { street, players } = choices;

  validateInteger(street, 'street', 1);
  validateInteger(players, 'players', 1, 2);

  const labels = {
    [STAGE_KEY]: `STAGE ${String(street)}`,
    [PLAYERS_KEY]: players === 1 ? '1 PLAYER' : '2 PLAYERS',
    [START_KEY]: 'START',
    [SCORES_KEY]: 'HIGH SCORES',
  };

  return MENU_ROWS.flatMap(({ key, top }) => {
    const text = labels[key];

    return [
      { x: 6.25, top, text: key, color: ink },
      { x: 12.5, top, text, color: key === START_KEY ? gold : white },
    ];
  });
}

/** Keep the menu's choices across sessions, including an interruption by the demo. */
export function lobby(game: Game): Lobby {
  validateObject(game, 'game');

  let streetIndex = 0;
  let players: 1 | 2 = 1;
  let furthest = Math.min(INITIAL_STREETS, game.streets.length) - 1;

  const screens: Lobby = {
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

      while (!game.isStopped()) {
        game.showCard(menu({ street: streetIndex + 1, players }), (screen) => {
          screen.draw(0, 0, game.assets.title, { width: 100, height: 100 });

          for (const { key, top } of MENU_ROWS) {
            const color = key === START_KEY ? gold : white;

            screen.fill(color, { left: 5, top: top - KEY_PADDING, width: 5, height: 7 });
          }
        });

        while (game.pollKey() !== undefined) {
          // A key held over from the previous screen cannot select a new option.
        }

        game.boundary('menu.ready');
        let visibleSince: number | undefined;

        while (!game.isStopped()) {
          if (
            visibleSince !== undefined &&
            nowMilliseconds(game.clock) - visibleSince >= DEMO_IDLE_MS
          ) {
            return game.newDemo();
          }

          const fire = game.readFire();
          const key = fire ? undefined : game.pollKey();

          if (fire || key === START_KEY) {
            return game.newGame(players, streetIndex);
          }

          if (key === SCORES_KEY) {
            await game.highScores.browse();
            break;
          }

          if (key === STAGE_KEY) {
            streetIndex = streetIndex === furthest ? 0 : streetIndex + 1;
            break;
          }

          if (key === PLAYERS_KEY) {
            players = players === 1 ? 2 : 1;
            break;
          }

          await game.waitFrame();
          visibleSince ??= nowMilliseconds(game.clock);
        }
      }

      return undefined;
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
