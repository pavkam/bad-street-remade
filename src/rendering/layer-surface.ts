import { colourOf, SCREEN_COLOURS } from './colour.js';
import type { Area, Picture, PicturePlace, Surface, TextStyle } from './index.js';

/** The pixels between two edges: `from` is the first, `to` the one after the last. */
interface Span {
  readonly from: number;
  readonly to: number;
}

/** The part of a text left of the place it is put at. */
const ALIGNMENT = { left: 0, centre: 0.5, right: 1 } as const;

/** One layer's surface: it takes what is drawn in the layer's measure to the pixels of its frame. */
export class LayerSurface implements Surface {
  /** `frame` is the part of `target` the layer covers, in pixels; `view` is what it shows of its world there. */
  constructor(
    private readonly target: Picture,
    private readonly frame: Area,
    private readonly view: Area,
  ) {}

  fill(colour: number, area: Area = this.view): void {
    const across = this.clip(this.across(area.left, area.width), this.frame.left, this.frame.width);
    const down = this.clip(this.down(area.top, area.height), this.frame.top, this.frame.height);
    const pixel = colourOf(colour);

    for (let line = down.from; line < down.to && across.from < across.to; line++) {
      const start = line * this.target.width;

      this.target.pixels.fill(pixel, start + across.from, start + across.to);
    }
  }

  picture(picture: Picture, place: PicturePlace): void {
    const { left, top, height, mirrored = false } = place;
    const down = this.down(top, height);
    const across = this.across(left, place.width ?? this.widthOf(picture, height));

    this.stretch(picture, across, down, mirrored);
  }

  text(text: string, style: TextStyle): void {
    const { font, x, top, height, align = 'left', colour, background } = style;
    const glyphs = font.glyphsOf(text);
    const width = glyphs.reduce((sum, glyph) => sum + this.widthOf(glyph, height), 0);
    let left = x - width * ALIGNMENT[align];

    if (background !== undefined) {
      this.fill(background, { left, top, width, height });
    }

    for (const glyph of glyphs) {
      const glyphWidth = this.widthOf(glyph, height);

      this.stretch(
        glyph,
        this.across(left, glyphWidth),
        this.down(top, height),
        false,
        colourOf(colour),
      );
      left += glyphWidth;
    }
  }

  /** How wide a picture is in the layer's measure when it stands this tall and keeps its shape. */
  private widthOf(picture: Picture, height: number): number {
    const { frame, view } = this;
    const pixels = (height * frame.height * picture.width) / (view.height * picture.height);

    return (pixels * view.width) / frame.width;
  }

  private across(left: number, width: number): Span {
    return span(left - this.view.left, width, this.frame.left, this.frame.width / this.view.width);
  }

  private down(top: number, height: number): Span {
    return span(top - this.view.top, height, this.frame.top, this.frame.height / this.view.height);
  }

  /** The part of a span inside the frame. */
  private clip({ from, to }: Span, start: number, length: number): Span {
    return { from: Math.max(from, start), to: Math.min(to, start + length) };
  }

  /** Draw each opaque pixel in its own colour or in `ink`. Skip transparent pixels. */
  private stretch(
    { width, height, pixels }: Picture,
    across: Span,
    down: Span,
    mirrored: boolean,
    ink?: number,
  ): void {
    const { target, frame } = this;
    const columns = this.clip(across, frame.left, frame.width);
    const lines = this.clip(down, frame.top, frame.height);
    const drawnWidth = across.to - across.from;
    const drawnHeight = down.to - down.from;

    for (let line = lines.from; line < lines.to; line++) {
      const row = Math.floor(((line - down.from) * height) / drawnHeight) * width;
      const start = line * target.width;

      for (let at = columns.from; at < columns.to; at++) {
        const along = mirrored ? across.to - 1 - at : at - across.from;
        const colour = pixels[row + Math.floor((along * width) / drawnWidth)];

        if (colour === undefined) {
          throw new RangeError('A picture holds fewer pixels than its size says');
        }

        if (colour !== SCREEN_COLOURS.Transparent) {
          target.pixels[start + at] = ink ?? colour;
        }
      }
    }
  }
}

/** The pixels something covers that begins `offset` into the view, when a unit is `scale` pixels. */
function span(offset: number, length: number, start: number, scale: number): Span {
  return {
    from: start + Math.round(offset * scale),
    to: start + Math.round((offset + length) * scale),
  };
}
