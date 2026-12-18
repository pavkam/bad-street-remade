import type { Game, ScreenLine } from '../game/index.js';
import { SCREEN_COLORS } from '../rendering/color.js';
import { validateInteger, validateObject } from '../utils.js';
import { nowMilliseconds, simulationSteps } from '../timing.js';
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

/** The title menu, including the choices currently offered to the player. */
export function menu(choices: { street: number; players: 1 | 2 }): ScreenLine[] {
  validateObject(choices, 'choices');

  const { street, players } = choices;

  validateInteger(street, 'street', 1);
  validateInteger(players, 'players', 1, 2);

  return [
    { x: 25, top: 20, text: 'BAD STREET BRAWLER', color: SCREEN_COLORS.highlight },
    { x: 32.5, top: 40, text: STAGE_KEY },
    { x: 42.5, top: 40, text: `STAGE ${String(street)}` },
    { x: 32.5, top: 48, text: PLAYERS_KEY },
    { x: 42.5, top: 48, text: players === 1 ? '1 PLAYER' : '2 PLAYERS' },
    { x: 32.5, top: 56, text: START_KEY },
    { x: 42.5, top: 56, text: 'START' },
    { x: 37.5, top: 76, text: 'PROGRAM', align: 'right' },
    { x: 42.5, top: 76, text: 'ANDREW DAVIE' },
    { x: 42.5, top: 80, text: 'DAVID PENTECOST' },
    { x: 37.5, top: 84, text: 'ART', align: 'right' },
    { x: 42.5, top: 84, text: 'RUSSEL COMTE' },
    { x: 12.5, top: 92, text: 'COPYRIGHT © 1987 BEAM SOFTWARE' },
    { x: 50, top: 96, text: 'ALL RIGHTS RESERVED', align: 'centre' },
  ];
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
      await game.showImage(assets.title, OPENING_IMAGE_MS);

      if (game.isStopped()) {
        return;
      }

      // Only the first menu starts with a fresh one-player panel.
      game.audio.playMusic();
      game.beginScreen();
      game.response.holdStreetEdge();
      game.hud.reset();
      game.startSession(game.newGame(1));
    },
    async choose() {
      game.response.clear();
      game.beginScreen();
      game.response.holdStreetEdge();
      game.audio.playMusic();
      game.boundary('menu.enter');

      if (players === 1) {
        game.hud.showLeader(game.highScores.leader);
      }

      while (!game.isStopped()) {
        game.showCard(menu({ street: streetIndex + 1, players }));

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

      if (session.timeIsUp()) {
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
