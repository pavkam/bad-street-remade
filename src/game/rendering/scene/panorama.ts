import { Screen } from '../screen.js';
import { copyPixels } from '../pixels.js';
import { lineOffset, type VideoBuffers } from '../video-buffers.js';
import { CGA_RGB, type DisplayProfile, EGA_RGB, TileGrid } from '../video-format.js';
import streetArt, { type CompiledStreet } from './compiled-street-art.js';

/** A rectangle of a panorama that a checkpoint redraws. */
interface PicturePatch {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8Array;
}

const COLUMN_PIXELS = TileGrid.PixelTileWidth;
/**
 * The camera can scroll one column past the artwork: Encounter 5 played from the opening earns its
 * second checkpoint after the last drawn column, releases the scroll gate and shows column 233
 * before the end hold applies. The original's EGA frame there (clear-5, stage frame 1560) shows
 * the scenery repeating with a period of 230 columns: its new right-hand column equals artwork
 * column 3. The repeat is a rule of the scroll, not of Encounter 5: every street reads a column at or
 * beyond its art as the column 230 earlier, and none fails. Encounter 5 is the only street whose
 * original frame pins the period; no other street's camera has been seen to read past its art, so
 * the same period there is the same rule applied without a frame of its own.
 */
const SCENERY_LOOP_COLUMNS = 230;
const CGA_INKS = [0, 3, 5, 7];
const EGA_INKS = EGA_RGB.map((rgb) => CGA_RGB.indexOf(rgb));

/** The display index of each ink a profile draws with: the first palette slot that holds it. */
function paletteIndices(inks: readonly number[]): readonly number[] {
  const indices: number[] = [];

  for (const [slot, ink] of inks.entries()) {
    indices[ink] ??= slot;
  }

  return indices;
}

const cgaIndices = paletteIndices(CGA_INKS);
const egaIndices = paletteIndices(EGA_INKS);

/** The street's scenery as one wide picture: its opening art, optionally with a checkpoint's patch redrawn over it. */
export class Panorama {
  private readonly rasters = new Map<DisplayProfile, Uint8Array>();

  /** `opening` holds one visible palette index per pixel, row by row. */
  constructor(
    readonly width: number,
    readonly height: number,
    private readonly opening: Uint8Array,
    private readonly patch?: PicturePatch,
  ) {}

  /** The visible RGBI palette index at a pixel, x from the left and y from the top of the art. */
  pixelAt(x: number, y: number): number {
    const { patch } = this;
    const inPatch =
      patch !== undefined &&
      x >= patch.x &&
      x < patch.x + patch.width &&
      y >= patch.y &&
      y < patch.y + patch.height;
    const ink = inPatch
      ? patch.pixels[(y - patch.y) * patch.width + x - patch.x]
      : this.opening[y * this.width + x];

    if (ink === undefined) {
      throw new RangeError(`Pixel (${String(x)}, ${String(y)}) is outside the panorama`);
    }

    return ink;
  }

  /**
   * Where a world pixel column reads the art: the camera can scroll past the end, and the scenery
   * then repeats `SCENERY_LOOP_COLUMNS` columns earlier (see that rule).
   */
  sourceX(worldX: number): number {
    return worldX >= this.width ? worldX - SCENERY_LOOP_COLUMNS * COLUMN_PIXELS : worldX;
  }

  /**
   * The panorama as display indices of a profile, so a screen line is a copy rather than a lookup
   * per pixel. It is built when first drawn.
   */
  raster(profile: DisplayProfile): Uint8Array {
    const cached = this.rasters.get(profile);

    if (cached) {
      return cached;
    }

    const indices = profile === 'ega' ? egaIndices : cgaIndices;
    const toIndex = (ink: number): number => {
      const index = indices[ink];

      if (index === undefined) {
        throw new Error(`Ink ${String(ink)} is not in the ${profile} palette`);
      }

      return index;
    };

    const raster = this.opening.map(toIndex);
    const { patch } = this;

    if (patch) {
      for (let row = 0; row < patch.height; row++) {
        const from = row * patch.width;

        raster.set(
          patch.pixels.subarray(from, from + patch.width).map(toIndex),
          (patch.y + row) * this.width + patch.x,
        );
      }
    }

    this.rasters.set(profile, raster);

    return raster;
  }
}

async function unpack(text: string): Promise<Uint8Array> {
  const compressed = Uint8Array.from(atob(text), (byte) => byte.charCodeAt(0));
  const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));

  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** One panorama for every checkpoint of a street: the opening, with the checkpoint's patch redrawn. */
async function readProfile(
  street: CompiledStreet,
  profile: DisplayProfile,
): Promise<readonly Panorama[]> {
  const { width, height } = street;
  const openingPixels = await unpack(street.opening[profile]);

  if (openingPixels.length !== width * height) {
    throw new Error(`Invalid ${profile} street picture size`);
  }

  const opening = new Panorama(width, height, openingPixels);

  return Promise.all(
    street.checkpoints.map(async (checkpoint) => {
      if (!checkpoint) {
        return opening;
      }

      const pixels = await unpack(checkpoint.pixels[profile]);

      if (pixels.length !== checkpoint.width * checkpoint.height) {
        throw new Error(`Invalid ${profile} checkpoint patch size`);
      }

      return new Panorama(width, height, openingPixels, { ...checkpoint, pixels });
    }),
  );
}

const panoramas = new Map<string, Readonly<Record<DisplayProfile, readonly Panorama[]>>>();
const columnsOf = new Map<string, { endColumn: number; firstColumns: readonly number[] }>();

await Promise.all(
  streetArt.map(async (street) => {
    const [cga, ega] = await Promise.all([readProfile(street, 'cga'), readProfile(street, 'ega')]);
    const entries = { cga, ega };

    panoramas.set(street.name, entries);
    columnsOf.set(street.name, { endColumn: street.endColumn, firstColumns: street.firstColumns });
  }),
);

/** The panorama named `name` at a checkpoint, shared by every street that draws it. */
export function getPanorama(
  name: string,
  checkpoint: number,
  profile: DisplayProfile,
): Panorama | undefined {
  return panoramas.get(name)?.[profile][checkpoint];
}

/** The columns the artwork's manifest states for a picture: where its end gate holds and where each checkpoint opens. */
export function panoramaColumns(
  name: string,
): { readonly endColumn: number; readonly firstColumns: readonly number[] } | undefined {
  return columnsOf.get(name);
}

/** A panorama and the first world column of the checkpoint that shows it. */
export interface StreetEntry {
  readonly panorama: Panorama;
  readonly firstColumn: number;
}

interface PixelRectangle {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * Restore one street line from `left` to `right` (pixels) in the work layer: the background cache
 * first, then the street's picture over the part of the line that has art. A line left of the art
 * keeps the cache, which holds what the screen showed before the street (the stage card), scrolled
 * with the street. The street itself is never cached: it is the picture at the camera's offset.
 */
export function paintStreetLine(
  { panorama, firstColumn }: StreetEntry,
  viewportLeft: number,
  buffers: VideoBuffers,
  line: number,
  left: number,
  right: number,
): void {
  const row = lineOffset(line);

  copyPixels(buffers.underlay, buffers.work, row + left, row + left, right - left);

  // Pixels before the entry's first column are not the street's yet.
  let x = Math.min(right, Math.max(left, firstColumn * TileGrid.PixelTileWidth - viewportLeft));
  const raster = panorama.raster(buffers.kind);
  const source = (line - Screen.street.top) * panorama.width;

  while (x < right) {
    const worldX = viewportLeft + x;
    const sourceX = panorama.sourceX(worldX);
    const run = Math.min(right - x, panorama.width - sourceX);

    buffers.work.set(raster.subarray(source + sourceX, source + sourceX + run), row + x);
    x += run;
  }
}

/** Project the street into the rectangle's lines of the work layer. */
export function paintStreetRectangle(
  street: StreetEntry,
  viewportLeft: number,
  buffers: VideoBuffers,
  bounds: PixelRectangle,
): void {
  for (let line = bounds.top; line < bounds.bottom; line++) {
    paintStreetLine(street, viewportLeft, buffers, line, bounds.left, bounds.right);
  }
}
