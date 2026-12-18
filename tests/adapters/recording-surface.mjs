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

/** Read the text as the menu and stage cards draw it, without their font and background. */
export function screenLines(screen) {
  return drawnBy(screen).map(({ x, top, text, align }) => ({
    x,
    top,
    text,
    ...(align && { align }),
  }));
}

/** Read the selected street and player count from the title menu. */
export function menuChoices(game) {
  const labels = screenLines(game.screenText).map((line) => line.text);

  return {
    street: Number(labels.find((label) => label.startsWith('STAGE ')).slice(6)),
    players: labels.includes('1 PLAYER') ? 1 : 2,
    furthest: game.lobby.furthestStreetId,
  };
}
