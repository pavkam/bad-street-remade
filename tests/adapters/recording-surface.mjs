/** A surface that keeps what a layer draws on it, in order. */
export class RecordingSurface {
  drawn = [];

  fill(colour, area) {
    this.drawn.push({ kind: 'fill', colour, ...area });
  }

  picture(picture, place) {
    this.drawn.push({ kind: 'picture', picture, ...place });
  }

  text(text, style) {
    this.drawn.push({ kind: 'text', text, ...style });
  }
}

/** What `layer` draws. */
export function drawnBy(layer) {
  const surface = new RecordingSurface();

  layer.draw(surface);

  return surface.drawn;
}
