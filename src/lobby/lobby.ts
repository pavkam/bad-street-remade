import type { Button, Game, KeyPress, ScreenLine } from '../game/index.js';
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
import type { KeyStore, Lobby } from './index.js';
import { keyChoice } from './key-choice.js';
import type { Refusal } from './key-sets.js';

/** Time from the first visible menu picture to the demo, in milliseconds. */
export const DEMO_IDLE_MS = 9_000;

// The card of the original's authors stays this long, unless a key sends it away sooner.
const ORIGINAL_CREDITS_MS = 6000;
const DEMO_EXIT_MS = 5556;
// The menu offers the first three streets of its order, and every street reached after them.
const INITIAL_STREETS = 3;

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

/** What a button is in a menu. */
const MENU_KEYS: Readonly<Record<Button, string>> = {
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
  attack: '\r',
};

/** The arrows work in every menu. The player's own keys do the same there as in a fight. */
function menuKey({ key, button }: KeyPress): string {
  return button === undefined || Object.values(MENU_KEYS).includes(key) ? key : MENU_KEYS[button];
}

/** Keep the menu's choices across sessions, including an interruption by the demo. */
export function lobby(game: Game, keyStore?: KeyStore): Lobby {
  validateObject(game, 'game');

  const keys = keyChoice(game.keyboard, keyStore);

  // The choice is a place in the menu's order of streets, not in the list of streets.
  let stage = 0;
  let furthest = Math.min(INITIAL_STREETS, game.streetOrder.length) - 1;

  const lastOffered = (): number => (game.godMode ? game.streetOrder.length - 1 : furthest);

  let visible: ReturnType<typeof menu> | undefined;
  let pointer: { row: number; activate: boolean; previous: boolean } | undefined;

  async function navigate(
    paused: boolean,
  ): Promise<'start' | 'demo' | 'resume' | 'leave' | 'quit'> {
    let page: MenuPage = 'main';
    let selected = 0;
    let parent = 0;
    let asking: Button | undefined;
    let refusal: Refusal | undefined;
    const { audio, keyboard } = game;

    /** Wait for the new key of a button, or for nothing any more. */
    function ask(button?: Button): void {
      asking = button;
      refusal = undefined;
      keyboard.purpose = button ? 'pick' : 'play';
    }

    keyboard.releaseAll();
    game.pollKey();

    try {
      while (!game.isStopped()) {
        const { godMode } = game;

        // Leaving god mode takes back the streets that were not reached.
        stage = Math.min(stage, lastOffered());

        const card = menu({
          street: stage + 1,
          sound: audio.soundEnabled,
          music: audio.musicEnabled,
          paused,
          godMode,
          page,
          selected,
          keys: keys.current,
          asking,
          refusal,
        });

        visible = card;
        game.highScores.closeTable();
        card.show(game);

        if (!paused && page === 'main') {
          game.boundary('menu.ready');
        }

        let visibleSince: number | undefined;

        // God mode can be switched from outside while the menu is up. It then draws its choices again.
        while (!game.isStopped() && godMode === game.godMode) {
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
          const press = click ? undefined : keyboard.nextPress();

          if (!click && press === undefined) {
            await game.waitFrame();
            visibleSince ??= nowMilliseconds(game.clock);
            continue;
          }

          if (asking) {
            // The pointer passing over another row does not take the question back. A click does.
            if (click && !click.activate) {
              continue;
            }

            if (press && press.code !== 'Escape') {
              refusal = keys.change(asking, press.code);

              if (refusal) {
                break;
              }
            }

            ask();

            if (press) {
              break;
            }
          }

          const key = press && menuKey(press);

          if (click) {
            if (!click.activate && selected === click.row) {
              continue;
            }

            selected = click.row;

            if (!click.activate) {
              break;
            }
          }

          if (key === 'Escape' || key === '\b' || (page === 'scores' && key !== undefined)) {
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

              const offered = lastOffered() + 1;

              stage = (stage + delta + offered) % offered;
              break;
            }

            case 'keys':
              keys.turn(key === 'ArrowLeft' || click?.previous ? -1 : 1);
              break;
            case 'up':
            case 'down':
            case 'left':
            case 'right':
            case 'attack':
              ask(action);
              break;
            case 'sound':
              audio.toggleSound();
              break;
            case 'music':
              audio.toggleMusic();
              break;
            case 'credits':
              // The game's sign with the authors of the original comes first, then the page of this game's.
              visible = undefined;
              await game.showImage(game.assets.title, ORIGINAL_CREDITS_MS, CREDITS);
              pointer = undefined;
              parent = selected;
              selected = 0;
              page = 'credits';
              break;
            case 'leave':
            case 'scores':
            case 'controls':
            case 'quit':
              // A tester changing streets has no progress to lose, so nothing asks twice.
              if (action === 'leave' && godMode) {
                return 'leave';
              }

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
      // The menu waited for the player anyway. Leaving it alone must not pause the next stage.
      game.pauseDue();
      visible = undefined;
      pointer = undefined;
      game.highScores.closeTable();
      ask();
      keyboard.releaseAll();
    }
  }

  function showFreshPanel(): void {
    game.hud.reset();
    game.startSession(game.newGame());
  }

  const screens: Lobby = {
    point(x, y, activate) {
      validateNumber(x, 'x');
      validateNumber(y, 'y');
      validateBoolean(activate, 'activate');

      if (!visible) {
        return game.highScores.point(x, y, activate);
      }

      const hit = visible.hit(x, y);

      if (hit === undefined) {
        return false;
      }

      if (!pointer?.activate) {
        pointer = { ...hit, activate };
      }

      return true;
    },
    linkAt(x, y) {
      validateNumber(x, 'x');
      validateNumber(y, 'y');

      return visible?.link(x, y);
    },
    get furthestStage() {
      return lastOffered();
    },
    chooseStage(place) {
      validateInteger(place, 'place', 0, game.streetOrder.length - 1);
      stage = Math.min(place, lastOffered());
    },
    offerStreet(streetIndex) {
      validateInteger(streetIndex, 'streetIndex', 0, game.streets.length - 1);
      const reached = game.streetOrder.indexOf(streetIndex);

      if (reached >= 0) {
        furthest = Math.max(furthest, reached);
      }
    },
    open() {
      // No card stands before the menu: the game opens on its choices.
      game.startSoundTimer();
      game.audio.playMusic();
      game.beginScreen();
      game.playfield.stop();
      showFreshPanel();
    },
    async choose() {
      game.beginScreen();
      game.playfield.stop();
      game.audio.playMusic();
      game.boundary('menu.enter');

      if (game.session.isDemo) {
        // Its score is nobody's.
        showFreshPanel();
      }

      game.hud.showLeader(game.highScores.leader);

      const action = await navigate(false);

      if (action === 'quit') {
        game.stop();

        return undefined;
      }

      if (action === 'demo') {
        // Clear away the last game's score and lives.
        showFreshPanel();

        return game.newDemo();
      }

      return game.newGame(requiredAt(game.streetOrder, stage));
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
