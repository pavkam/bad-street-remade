import { type Game, MUSIC_KEY, type ScreenLine, SOUND_KEY } from '../game/index.js';
import { TextCell } from '../geometry.js';
import { SCREEN_COLORS } from '../rendering/color.js';
import { requiredAt, validateBoolean, validateInteger, validateObject } from '../utils.js';
import { SCORE_BACK } from './index.js';

const { text: gold, highlight: white, cyan, coral, ink } = SCREEN_COLORS;
const LEFT = 2.5;
const RIGHT = 42.5;
const CENTRE = (LEFT + RIGHT) / 2;
const ROW_HEIGHT = 8.5;
const INSET = TextCell.width / 2;
const LABEL = LEFT + 2 * TextCell.width;
const VALUE = RIGHT - INSET;
const CHEVRONS = '< >';
const FIRST_ROW = {
  title: 18,
  pause: 24,
  controls: 78,
  scores: SCORE_BACK.top + TextCell.height / 2,
  confirm: 49,
};
const HELP_TOP = 19;
const HELP_GAP = 8;
const HEADING_CELL = 4.375;
const SELECTION_HEIGHT = 7.5;
const CONTROLS = [
  ['LEFT/RIGHT', 'WALK'],
  ['UP', 'JUMP'],
  ['DOWN', 'CROUCH'],
  ['ENTER', 'ATTACK'],
  ['ESC', 'PAUSE'],
] as const;

type Action =
  | 'start'
  | 'stage'
  | 'players'
  | 'sound'
  | 'music'
  | 'controls'
  | 'scores'
  | 'quit'
  | 'resume'
  | 'leave'
  | 'back'
  | 'confirm';

const SHORTCUTS = new Map<string, Action>([
  ['1', 'stage'],
  ['2', 'players'],
  ['3', 'start'],
  ['4', 'scores'],
]);

/** A page of the title or pause menu. Only the title menu offers a new game. */
export type MenuPage = 'main' | 'controls' | 'scores' | 'confirm';

/** Lay out the visible choices and their hit areas together, in canvas percentages. */
export function menu(choices: {
  street: number;
  players: 1 | 2;
  sound: boolean;
  music: boolean;
  paused: boolean;
  page: MenuPage;
  selected: number;
}): {
  readonly actions: readonly Action[];
  readonly lines: readonly ScreenLine[];
  show(game: Game): void;
  actionFor(key: string): Action | undefined;
  hit(x: number, y: number): { row: number; previous: boolean } | undefined;
} {
  validateObject(choices, 'choices');
  const { street, players, sound, music, paused, page, selected } = choices;

  validateInteger(street, 'street', 1);
  validateInteger(players, 'players', 1, 2);
  validateBoolean(sound, 'sound');
  validateBoolean(music, 'music');
  validateBoolean(paused, 'paused');

  const rows: { action: Action; label: string; value?: string }[] = [];
  const lines: ScreenLine[] = [];
  let heading = paused ? 'PAUSED' : 'MAIN MENU';
  const first = page === 'main' ? (paused ? FIRST_ROW.pause : FIRST_ROW.title) : FIRST_ROW[page];

  switch (page) {
    case 'main':
      if (paused) {
        rows.push({ action: 'resume', label: 'RESUME' });
      } else {
        rows.push(
          { action: 'start', label: 'START GAME' },
          { action: 'stage', label: `STAGE ${String(street)}`, value: CHEVRONS },
          { action: 'players', label: players === 1 ? '1 PLAYER' : '2 PLAYERS', value: CHEVRONS },
        );
      }

      rows.push(
        { action: 'sound', label: 'ALL SOUND', value: sound ? 'ON' : 'OFF' },
        { action: 'music', label: 'MUSIC', value: !music ? 'OFF' : sound ? 'ON' : 'MUTED' },
        { action: 'controls', label: 'CONTROLS' },
        { action: 'scores', label: 'HIGH SCORES' },
        paused ? { action: 'leave', label: 'MAIN MENU' } : { action: 'quit', label: 'QUIT' },
      );
      break;
    case 'controls':
      heading = 'CONTROLS';

      for (const [index, [key, move]] of CONTROLS.entries()) {
        lines.push(
          { x: LEFT, top: HELP_TOP + index * HELP_GAP, text: key, color: cyan },
          { x: RIGHT, top: HELP_TOP + index * HELP_GAP, text: move, color: white, align: 'right' },
        );
      }

      lines.push(
        { x: CENTRE, top: 60, text: 'HOLD A DIRECTION', color: gold, align: 'centre' },
        { x: CENTRE, top: 66, text: 'WITH ATTACK', color: gold, align: 'centre' },
      );
      rows.push({ action: 'back', label: 'BACK' });
      break;
    case 'scores':
      rows.push({ action: 'back', label: 'BACK' });
      break;
    case 'confirm':
      heading = paused ? 'END GAME?' : 'QUIT?';
      lines.push(
        {
          x: CENTRE,
          top: 28,
          text: paused ? 'YOU WILL LOSE' : 'RETURN TO THE',
          color: white,
          align: 'centre',
        },
        {
          x: CENTRE,
          top: 35,
          text: paused ? 'YOUR PROGRESS.' : 'PLAY SCREEN?',
          color: white,
          align: 'centre',
        },
      );
      rows.push(
        { action: 'back', label: 'CANCEL' },
        { action: 'confirm', label: paused ? 'END GAME' : 'QUIT' },
      );
      break;
    default:
      throw new RangeError('Unknown menu page');
  }

  validateInteger(selected, 'selected', 0, rows.length - 1);

  const active = requiredAt(rows, selected);
  const bar =
    page === 'scores'
      ? SCORE_BACK
      : {
          left: LEFT,
          top: first - TextCell.height / 2,
          width: RIGHT - LEFT,
          height: SELECTION_HEIGHT,
        };
  const headingWidth = Math.min(RIGHT - LEFT, heading.length * HEADING_CELL);
  const title = {
    x: CENTRE,
    text: heading,
    align: 'centre',
    width: headingWidth,
    height: 7,
  } as const;

  lines.push({ ...title, top: 6, color: coral }, { ...title, top: 5, color: gold });

  for (const [index, { label, value, action }] of rows.entries()) {
    const y = first + index * ROW_HEIGHT;
    const color = index === selected ? ink : white;

    if (index === selected) {
      lines.push({ x: LEFT + INSET, top: y, text: '>', color });
    }

    lines.push({ x: LABEL, top: y, text: label, color });

    if (value) {
      lines.push({
        x: VALUE,
        top: y,
        align: 'right',
        text: value,
        color:
          index === selected
            ? ink
            : value === 'OFF' || (action === 'music' && !sound)
              ? coral
              : cyan,
      });
    }
  }

  if (page === 'controls') {
    lines.push({ x: CENTRE, top: 90, text: 'ESC OR ENTER', color: cyan, align: 'centre' });
  } else {
    let hint = paused ? 'ESC  RESUME' : 'UP/DOWN  MOVE';

    if (page === 'confirm') {
      hint = 'ESC  BACK';
    } else if (active.value) {
      hint = '< >  CHANGE';
    }

    lines.push(
      { x: CENTRE, top: 86, text: hint, color: cyan, align: 'centre' },
      { x: CENTRE, top: 92, text: 'ENTER  SELECT', color: white, align: 'centre' },
    );
  }

  return {
    actions: rows.map(({ action }) => action),
    lines,
    show(game) {
      if (page === 'scores') {
        game.highScores.showTable();

        return;
      }

      const artwork = paused ? game.assets.pause : game.assets.menu;

      game.showCard(lines, (screen) => {
        screen.draw(0, 0, artwork, { width: 100, height: 100 });
        screen.fill(cyan, { left: LEFT, top: 14, width: RIGHT - LEFT, height: 0.5 });
        screen.fill(gold, { ...bar, top: bar.top + selected * ROW_HEIGHT });
      });
    },
    actionFor(key) {
      switch (key) {
        case '\r':
        case 'Numpad5':
          return active.action;
        case 'ArrowLeft':
        case 'ArrowRight':
          return active.value ? active.action : undefined;
        case MUSIC_KEY:
          return 'music';
        case SOUND_KEY:
          return 'sound';
        default:
          return !paused && page === 'main' ? SHORTCUTS.get(key) : undefined;
      }
    },
    hit(x, y) {
      const row = Math.floor((y - bar.top + (ROW_HEIGHT - bar.height) / 2) / ROW_HEIGHT);

      if (x < bar.left || x >= bar.left + bar.width || !rows[row]) {
        return undefined;
      }

      const arrows = CHEVRONS.length * TextCell.width;

      return { row, previous: x >= VALUE - arrows && x < VALUE - arrows / 2 };
    },
  };
}
