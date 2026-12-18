import { SCREEN_COLORS } from '../../dist/rendering/color.js';

/** A surface that keeps what a component draws on it, in order. */
export class RecordingSurface {
  drawn = [];

  fill(color, area) {
    this.drawn.push({ kind: 'fill', color, ...area });
  }

  draw(x, y, source, textOrExtra, extra) {
    if (typeof textOrExtra === 'string') {
      this.drawn.push({
        kind: 'text',
        text: textOrExtra,
        font: source,
        x,
        top: y,
        color: SCREEN_COLORS.text,
        ...extra,
      });
    } else {
      this.drawn.push({ kind: 'picture', picture: source, left: x, top: y, ...textOrExtra });
    }
  }
}

/** What `component` draws. */
export function drawnBy(component) {
  const surface = new RecordingSurface();

  component.draw(surface);

  return surface.drawn;
}
