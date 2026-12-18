/** A surface that keeps what a layer draws on it, in order. */
export class RecordingSurface {
  drawn = [];

  fill(color, area) {
    this.drawn.push({ kind: 'fill', color, ...area });
  }

  picture(picture, place) {
    this.drawn.push({ kind: 'picture', picture, ...place });
  }

  text(text, font, style) {
    this.drawn.push({ kind: 'text', text, font, ...style });
  }
}

/** What `layer` draws. */
export function drawnBy(layer) {
  const surface = new RecordingSurface();

  layer.draw(surface);

  return surface.drawn;
}
