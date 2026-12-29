import type { Button, ScreenLine } from '../game/index.js';
import { SCREEN_COLORS } from '../rendering/color.js';
import type { Image, Surface } from '../rendering/index.js';
import mouth from '../../assets/graphics/keys.png';
import tooth from '../../assets/graphics/key.png';
import gap from '../../assets/graphics/key-gap.png';
import gold from '../../assets/graphics/key-hit.png';
import halfGold from '../../assets/graphics/key-hit-half.png';
import wideGold from '../../assets/graphics/key-hit-wide.png';
import up from '../../assets/graphics/key-up.png';
import down from '../../assets/graphics/key-down.png';
import left from '../../assets/graphics/key-left.png';
import { keyNames } from './key-names.js';
import type { KeySet } from './key-sets.js';

// The keys are the brawler's teeth, three across and three down in his open mouth. The one that hits is gold.
const TOOTH = { width: 12.5, height: 16 } as const;
const COLUMNS = 3;
const MOUTH = { middle: 73, top: 29.5 } as const;
const LETTER = { width: 6.25, height: 10 } as const;
const WORD = { width: 3.75, height: 6 } as const;
const ARROW = { width: 5.625, height: 9 } as const;
/** How much of a tooth a word may cover. */
const WORD_ROOM = 0.72;
/** The words stand on the face of the tooth, above its middle. */
const FACE_MIDDLE = 0.44;

const ARROWS: ReadonlyMap<string, { readonly picture: Image; readonly mirrored?: boolean }> =
  new Map([
    ['UP', { picture: up }],
    ['DOWN', { picture: down }],
    ['LEFT', { picture: left }],
    ['RIGHT', { picture: left, mirrored: true }],
  ]);

/** A tooth, by its middle and its row. */
interface Tooth {
  readonly button: Button;
  readonly name: string;
  readonly middle: number;
  readonly row: number;
  /** How many places it takes across. */
  readonly places: number;
}

/** Set the teeth the way the keys lie on the keyboard. */
function teethOf({ keys, cross = false }: KeySet): readonly Tooth[] {
  const one = (button: Button, column: number, row: number): Tooth => ({
    button,
    name: keyNames(keys[button])[0] ?? '',
    middle: MOUTH.middle + column * TOOTH.width,
    row,
    places: 1,
  });
  const directions = [
    one('up', 0, 0),
    one('left', -1, 1),
    one('right', 1, 1),
    one('down', 0, cross ? 2 : 1),
  ];

  if (cross) {
    return [...directions, one('attack', 0, 1)];
  }

  // Below the directions lie one long key, or two that share its place, or a small one for a letter.
  const names = keyNames(keys.attack);
  const places = names.join('').length === 1 ? 1 : COLUMNS / names.length;
  const first = MOUTH.middle - ((names.length - 1) * places * TOOTH.width) / 2;

  return [
    ...directions,
    ...names.map((name, index) => ({
      button: 'attack' as const,
      name,
      middle: first + index * places * TOOTH.width,
      row: 2,
      places,
    })),
  ];
}

function pictureOf({ button, places }: Tooth): Image {
  if (button !== 'attack') {
    return tooth;
  }

  return places === 1 ? gold : places === COLUMNS ? wideGold : halfGold;
}

/** The open mouth with the keys of a set. The key that is being changed is knocked out. */
export function keyPicture(
  set: KeySet,
  missing?: Button,
): {
  readonly lines: readonly ScreenLine[];
  paint(screen: Surface): void;
  /** The button of the tooth at a place in percentages of the screen. */
  buttonAt(x: number, y: number): Button | undefined;
} {
  const teeth = teethOf(set);
  const lines: ScreenLine[] = [];

  for (const { button, name, middle, row, places } of teeth) {
    // The number pad prints its digit alone.
    const text = button === missing ? '?' : name.replace('NUM ', '');

    if (button !== missing && ARROWS.has(name)) {
      continue;
    }

    const { width, height } = text.length === 1 ? LETTER : WORD;

    lines.push({
      x: middle,
      top: MOUTH.top + (row + FACE_MIDDLE) * TOOTH.height - height / 2,
      text,
      align: 'centre',
      color: button === missing ? SCREEN_COLORS.text : SCREEN_COLORS.ink,
      width: Math.min(text.length * width, places * TOOTH.width * WORD_ROOM),
      height,
    });
  }

  return {
    lines,
    buttonAt(x, y) {
      const row = Math.floor((y - MOUTH.top) / TOOTH.height);

      return teeth.find(
        (each) => each.row === row && Math.abs(x - each.middle) < (each.places * TOOTH.width) / 2,
      )?.button;
    },
    paint(screen) {
      screen.draw(0, 0, mouth, { width: 100, height: 100 });

      for (const each of teeth) {
        const { button, name, middle, row } = each;
        const top = MOUTH.top + row * TOOTH.height;

        if (button === missing) {
          screen.draw(middle - TOOTH.width / 2, top, gap, TOOTH);
          continue;
        }

        const width = each.places * TOOTH.width;

        screen.draw(middle - width / 2, top, pictureOf(each), { width, height: TOOTH.height });

        const arrow = ARROWS.get(name);

        if (arrow) {
          screen.draw(
            middle - ARROW.width / 2,
            top + FACE_MIDDLE * TOOTH.height - ARROW.height / 2,
            arrow.picture,
            { ...ARROW, mirrored: arrow.mirrored ?? false },
          );
        }
      }
    },
  };
}
