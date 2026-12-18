/** A surface that keeps what a component draws on it, in order. */
export class RecordingSurface {
  drawn = [];

  fill(color, area) {
    this.drawn.push({ kind: 'fill', color, ...area });
  }

  image(picture, { left = 0, top = 0, ...place } = {}) {
    this.drawn.push({ kind: 'picture', picture, left, top, ...place });
  }

  text(text, font, style) {
    this.drawn.push({ kind: 'text', text, font, ...style });
  }
}

/** What `component` draws. */
export function drawnBy(component) {
  const surface = new RecordingSurface();

  component.draw(surface);

  return surface.drawn;
}
