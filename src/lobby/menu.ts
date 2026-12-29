import type { Button, Game, ScreenLine } from '../game/index.js';
import { TextCell } from '../geometry.js';
import { SCREEN_COLORS } from '../rendering/color.js';
import { requiredAt, validateBoolean, validateInteger, validateObject } from '../utils.js';
import { SCORE_BACK } from './index.js';
import { buttonName, directionsName } from './key-names.js';
import { keyPicture } from './key-picture.js';
import { BUTTONS, KEY_SETS, type KeySet, type Refusal } from './key-sets.js';
import github from '../../assets/graphics/menu-github.png';

/** Where the game's source lives. The brawling cat on the title menu leads there. */
export const REPOSITORY = 'https://github.com/pavkam/bad-street-remade';

const { text: gold, highlight: white, cyan, coral, ink } = SCREEN_COLORS;
const LEFT = 2.5;
const RIGHT = 42.5;
const CENTRE = (LEFT + RIGHT) / 2;
const ROW_HEIGHT = 8.5;
// The title menu has one choice more than the others and the keys below them, so its rows stand closer.
const TITLE_ROW_HEIGHT = 8;
const INSET = TextCell.width / 2;
const LABEL = LEFT + 2 * TextCell.width;
const VALUE = RIGHT - INSET;
const CHEVRONS = '< >';
const FIRST_ROW = {
  title: 19,
  pause: 24,
  controls: 19,
  credits: 78,
  scores: SCORE_BACK.top + TextCell.height / 2,
  confirm: 49,
};
const HELP_TOP = 80;
const HELP_GAP = 5;
const HEADING_CELL = 4.375;
const SELECTION_HEIGHT = 7.5;
// The player's keys stand under the choices of the title menu, with what they do.
const KEYS_TOP = 83.5;
const KEYS_GAP = 5;
// Who made this game, after the card of the original's authors. A name follows what it is credited for.
const MAKERS = [
  ['ORIGINAL PUBLISHER', 'MINDSCAPE'],
  ['BROWSER REMAKE', 'ALEXANDRU CIOBANU'],
  ['ILLUSTRATION TOOL', 'OPENAI IMAGEGEN'],
  ['PRESS START 2P FONT', 'CODEMAN38'],
] as const;
const MAKERS_TOP = 18;
const MAKERS_GAP = 14.5;
const NAME_DROP = 5.5;
// The cat stands on the pavement in the corner of the title menu's picture, at the size it is drawn.
const CAT = { left: 87.75, top: 81, width: 11.75, height: 18.75 } as const;
// The sign over its head says where it leads, and is part of the link.
const SIGN_HEIGHT = 5.5;
const SIGN = {
  left: CAT.left,
  top: CAT.top - SIGN_HEIGHT,
  width: CAT.width,
  height: SIGN_HEIGHT,
} as const;
/** What each button does in a fight, in as many letters as leave room for its key. */
const MOVES: Readonly<Record<Button, string>> = {
  up: 'JUMP',
  down: 'CROUCH',
  left: 'LEFT',
  right: 'RIGHT',
  attack: 'HIT',
};

type Action =
  | 'start'
  | 'stage'
  | 'sound'
  | 'music'
  | 'controls'
  | 'keys'
  | Button
  | 'scores'
  | 'credits'
  | 'quit'
  | 'resume'
  | 'leave'
  | 'back'
  | 'confirm';

/** A page of the title or pause menu. Only the title menu offers a new game. */
export type MenuPage = 'main' | 'controls' | 'scores' | 'credits' | 'confirm';

/** Two lines of help and a hint for the Controls page. */
function helpFor(
  { key, value }: { readonly key?: boolean; readonly value?: string },
  asking: Button | undefined,
  refusal: Refusal | undefined,
): readonly [string, string, string] {
  if (asking) {
    const hint = 'ESC  CANCEL';

    switch (refusal) {
      case 'unusable':
        return ['NOT THAT ONE.', 'ANOTHER KEY?', hint];
      case 'attack-only':
        return ['ENTER AND CTRL', 'CAN ONLY HIT', hint];
      case 'browser':
        return ['CTRL+W, T OR N', "IS THE BROWSER'S", hint];
      case 'taken':
        return ['THAT KEY IS', 'NEEDED ELSEWHERE', hint];
      case undefined:
        // Left and right are where to walk, the others what to do.
        return [
          'PRESS A KEY',
          asking === 'left' || asking === 'right'
            ? `TO GO ${MOVES[asking]}`
            : `TO ${MOVES[asking]}`,
          hint,
        ];
    }
  }

  return [
    'HOLD A DIRECTION',
    'AND HIT',
    key ? 'ENTER  CHANGE' : value ? '< >  CHANGE' : 'ENTER  SELECT',
  ];
}

/** Lay out the visible choices and their hit areas together, in canvas percentages. */
export function menu(choices: {
  street: number;
  sound: boolean;
  music: boolean;
  paused: boolean;
  /** The title menu says that the tester's game is on: every street, and lives without end. */
  godMode?: boolean;
  page: MenuPage;
  selected: number;
  /** The keys the player has. */
  keys?: KeySet;
  /** The button waiting for its new key. */
  asking?: Button | undefined;
  /** Why the last key could not be its key. */
  refusal?: Refusal | undefined;
}): {
  readonly actions: readonly Action[];
  readonly lines: readonly ScreenLine[];
  show(game: Game): void;
  actionFor(key: string): Action | undefined;
  hit(x: number, y: number): { row: number; previous: boolean } | undefined;
  /** The address a click at this place opens, when a picture there leads off the page. */
  link(x: number, y: number): string | undefined;
} {
  validateObject(choices, 'choices');
  const {
    street,
    sound,
    music,
    paused,
    godMode = false,
    page,
    selected,
    keys = KEY_SETS[0],
    asking,
    refusal,
  } = choices;

  validateInteger(street, 'street', 1);
  validateBoolean(sound, 'sound');
  validateBoolean(music, 'music');
  validateBoolean(paused, 'paused');
  validateBoolean(godMode, 'godMode');

  // Left and right change the value of a row, unless it is a key.
  const rows: { action: Action; label: string; value?: string; key?: boolean }[] = [];
  const lines: ScreenLine[] = [];
  let heading = paused ? 'PAUSED' : godMode ? 'GOD MODE' : 'MAIN MENU';
  const first = page === 'main' ? (paused ? FIRST_ROW.pause : FIRST_ROW.title) : FIRST_ROW[page];
  const front = page === 'main' && !paused;
  const rowHeight = front ? TITLE_ROW_HEIGHT : ROW_HEIGHT;

  switch (page) {
    case 'main':
      if (paused) {
        rows.push({ action: 'resume', label: 'RESUME' });
      } else {
        rows.push(
          { action: 'start', label: 'START GAME' },
          { action: 'stage', label: `STAGE ${String(street)}`, value: CHEVRONS },
        );
      }

      rows.push(
        { action: 'sound', label: 'ALL SOUND', value: sound ? 'ON' : 'OFF' },
        { action: 'music', label: 'MUSIC', value: !music ? 'OFF' : sound ? 'ON' : 'MUTED' },
        { action: 'controls', label: 'CONTROLS' },
        { action: 'scores', label: 'HIGH SCORES' },
      );

      if (paused) {
        rows.push({ action: 'leave', label: 'MAIN MENU' });
      } else {
        rows.push({ action: 'credits', label: 'CREDITS' }, { action: 'quit', label: 'QUIT' });
      }

      break;
    case 'controls':
      heading = 'CONTROLS';

      rows.push(
        { action: 'keys', label: keys.name, value: CHEVRONS },
        ...BUTTONS.map((button) => ({
          action: button,
          label: MOVES[button],
          value: button === asking ? '?' : buttonName(keys.keys[button]),
          key: true,
        })),
        { action: 'back', label: 'BACK' },
      );
      break;
    case 'scores':
      rows.push({ action: 'back', label: 'BACK' });
      break;
    case 'credits':
      heading = 'CREDITS';

      for (const [index, [credit, name]] of MAKERS.entries()) {
        const top = MAKERS_TOP + index * MAKERS_GAP;
        // A long line is drawn narrower, to stay inside the column.
        const fit = (text: string): { width?: number } =>
          text.length * TextCell.width > RIGHT - LEFT ? { width: RIGHT - LEFT } : {};

        lines.push(
          { x: CENTRE, top, text: credit, color: cyan, align: 'centre', ...fit(credit) },
          {
            x: CENTRE,
            top: top + NAME_DROP,
            text: name,
            color: white,
            align: 'centre',
            ...fit(name),
          },
        );
      }

      rows.push({ action: 'back', label: 'BACK' });
      break;
    case 'confirm':
      heading = paused ? 'END GAME?' : 'QUIT?';
      lines.push(
        {
          x: CENTRE,
          top: 28,
          text: paused ? 'YOU WILL LOSE' : 'FORGET STREETS',
          color: white,
          align: 'centre',
        },
        {
          x: CENTRE,
          top: 35,
          text: paused ? 'YOUR PROGRESS.' : 'YOU REACHED?',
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
  const picture = keyPicture(keys, asking);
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
    const y = first + index * rowHeight;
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
    const [first, second, third] = helpFor(active, asking, refusal);

    lines.push(
      { x: CENTRE, top: HELP_TOP, text: first, color: gold, align: 'centre' },
      { x: CENTRE, top: HELP_TOP + HELP_GAP, text: second, color: gold, align: 'centre' },
      { x: CENTRE, top: 92, text: third, color: cyan, align: 'centre' },
      ...picture.lines,
    );
  } else if (page === 'credits') {
    lines.push({ x: CENTRE, top: 90, text: 'ESC OR ENTER', color: cyan, align: 'centre' });
  } else if (front) {
    lines.push({
      x: SIGN.left + SIGN.width / 2,
      top: SIGN.top + (SIGN.height - TextCell.height) / 2,
      text: 'GITHUB',
      color: gold,
      align: 'centre',
      width: SIGN.width - 1,
    });

    // The first screen says which keys play the game. The choices show their own arrows.
    const uses = [
      [directionsName(keys.keys), 'MOVE'],
      [buttonName(keys.keys.attack), 'OK/HIT'],
      ['ESC', 'MENU/BACK'],
    ] as const;

    for (const [index, [key, use]] of uses.entries()) {
      const top = KEYS_TOP + index * KEYS_GAP;

      lines.push(
        { x: LEFT, top, text: key, color: cyan },
        { x: RIGHT, top, text: use, color: white, align: 'right' },
      );
    }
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

      const { assets } = game;
      const artwork = page === 'controls' ? assets.keys : paused ? assets.pause : assets.menu;

      game.showCard(lines, (screen) => {
        screen.draw(0, 0, artwork, { width: 100, height: 100 });

        if (page === 'controls') {
          picture.paint(screen);
        }

        screen.fill(cyan, { left: LEFT, top: 14, width: RIGHT - LEFT, height: 0.5 });
        screen.fill(gold, { ...bar, top: bar.top + selected * rowHeight });

        if (front) {
          screen.fill(ink, SIGN);
          screen.draw(CAT.left, CAT.top, github, { width: CAT.width, height: CAT.height });
        }
      });
    },
    actionFor(key) {
      switch (key) {
        case '\r':
          return active.action;
        case 'ArrowLeft':
        case 'ArrowRight':
          return active.value && !active.key ? active.action : undefined;
        default:
          return undefined;
      }
    },
    hit(x, y) {
      const tooth = page === 'controls' ? picture.buttonAt(x, y) : undefined;

      // A tooth is the row of its key.
      if (tooth) {
        return { row: rows.findIndex(({ action }) => action === tooth), previous: false };
      }

      const row = Math.floor((y - bar.top + (rowHeight - bar.height) / 2) / rowHeight);

      if (x < bar.left || x >= bar.left + bar.width || !rows[row]) {
        return undefined;
      }

      const arrows = CHEVRONS.length * TextCell.width;

      return { row, previous: x >= VALUE - arrows && x < VALUE - arrows / 2 };
    },
    link(x, y) {
      const inside =
        x >= SIGN.left && x < SIGN.left + SIGN.width && y >= SIGN.top && y < CAT.top + CAT.height;

      return front && inside ? REPOSITORY : undefined;
    },
  };
}
