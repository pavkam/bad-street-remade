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

// Record the actual card requests in tests that inspect text without a font or a running clock.
const cards = new WeakMap();

export function watchCards(game) {
  const { showCard } = game;

  game.showCard = (lines, paint) => {
    cards.set(game, lines);
    showCard(lines, paint);
  };

  return game;
}

export function screenLines(game) {
  return (cards.get(game) ?? []).map(({ x, top, text, align }) => ({
    x,
    top,
    text,
    ...(align && { align }),
  }));
}

/** Read the selected street and player count from the title menu. */
export function menuChoices(game) {
  const labels = screenLines(game).map((line) => line.text);

  return {
    street: Number(labels.find((label) => label.startsWith('STAGE ')).slice(6)),
    players: labels.includes('1 PLAYER') ? 1 : 2,
    furthest: game.lobby.furthestStreetIndex + 1,
  };
}
