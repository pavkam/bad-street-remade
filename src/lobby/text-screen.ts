import { colorOf, SCREEN_COLORS } from '../rendering/color.js';
import type { Font } from '../rendering/index.js';
import { validateFont } from '../rendering/validation.js';
import { ok, validateArray, validateNumber, validateObject } from '../utils.js';
import { type ScreenLine, TEXT_HEIGHT, type TextScreen } from './index.js';

/** Hold the menu, stage cards or score table until the game clears the screen. */
export function textScreen(font: Font): TextScreen {
  validateFont(font);

  const lines: ScreenLine[] = [];
  let offset: (() => number) | undefined;

  return {
    show(additions) {
      validateArray(additions, 'additions');

      for (const line of additions) {
        validateObject(line, 'line');
        validateNumber(line.x, 'line.x');
        validateNumber(line.top, 'line.top');

        if (typeof line.text !== 'string') {
          throw new TypeError('line.text must be a string');
        }

        if (line.align !== undefined && !['centre', 'right'].includes(line.align)) {
          throw new RangeError('line.align must be centre or right');
        }

        if (line.color !== undefined) {
          colorOf(line.color);
        }
      }

      for (const line of additions) {
        lines.push({ ...line });
      }
    },
    clear() {
      lines.length = 0;
      offset = undefined;
    },
    leaveWith(camera) {
      validateObject(camera, 'camera');
      validateObject(camera.view, 'camera.view');
      validateNumber(camera.view.left, 'camera.view.left');
      validateNumber(camera.view.width, 'camera.view.width');

      if (camera.view.width <= 0) {
        throw new RangeError('camera.view.width must be positive');
      }

      const { left } = camera.view;

      offset = () => {
        const view = camera.view;

        ok(view.width > 0, 'A scrolling view must have positive width');

        return ((view.left - left) * 100) / view.width;
      };
    },
    draw(screen) {
      validateObject(screen, 'screen');

      if (typeof screen.draw !== 'function' || (offset && typeof screen.view !== 'function')) {
        throw new TypeError('screen must support drawing and scrolling when needed');
      }

      const surface = offset
        ? screen.view({ left: offset(), top: 0, width: 100, height: 100 })
        : screen;

      for (const { x, top, text, ...style } of lines) {
        surface.draw(x, top, font, text, {
          ...style,
          height: TEXT_HEIGHT,
          background: SCREEN_COLORS.ground,
        });
      }
    },
  };
}
