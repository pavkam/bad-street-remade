import { Screen } from '../screen.js';
import { copyPixels, lineOffset, type VideoBuffers } from '../video-buffers.js';
import streetArt, { type CompiledStreet } from './compiled-street-art.js';

/** A rectangle of a panorama that a restart point redraws. */
interface PicturePatch {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8Array;
}

// eslint-disable-next-line names/no-alias-constant -- agent-session is changing this file (the lead left it to them); the alias goes with that change
const COLUMN_PIXELS = Screen.tileSize;
/**
 * The camera can scroll one column past the artwork: Encounter 5 played from the opening earns its
 * second checkpoint after the last drawn column, releases the scroll gate and shows column 233
 * before the end hold applies. The DOS game's EGA frame there (clear-5, stage frame 1560) shows
 * the scenery repeating with a period of 230 columns: its new right-hand column equals artwork
 * column 3. The repeat is a rule of the scroll, not of Encounter 5: every street reads a column at or
 * beyond its art as the column 230 earlier, and none fails. Encounter 5 is the only street whose
 * recorded frame pins the period; no other street's camera has been seen to read past its art, so
 * the same period there is the same rule applied without a frame of its own.
 */
const SCENERY_LOOP_COLUMNS = 230;

/** The street's scenery as one wide picture: its opening art, optionally with a patch redrawn over it. */
export class Panorama {
  /** `opening` holds one visible palette index per pixel, row by row. */
  constructor(
    readonly width: number,
    readonly height: number,
    private readonly opening: Uint8Array,
    private readonly patch?: PicturePatch,
  ) {}

  /**
   * Where a world pixel column reads the art: the camera can scroll past the end, and the scenery
   * then repeats `SCENERY_LOOP_COLUMNS` columns earlier (see that rule).
   */
  sourceX(worldX: number): number {
    return worldX >= this.width ? worldX - SCENERY_LOOP_COLUMNS * COLUMN_PIXELS : worldX;
  }

  /** Copies `count` pixels of the art's row `row`, from column `x`, into `target` at `at`. */
  copyRow(row: number, x: number, count: number, target: Uint8Array, at: number): void {
    const start = row * this.width + x;
    const { patch } = this;

    target.set(this.opening.subarray(start, start + count), at);

    if (patch && row >= patch.y && row < patch.y + patch.height) {
      const from = Math.max(x, patch.x);
      const to = Math.min(x + count, patch.x + patch.width);

      if (from < to) {
        const patchStart = (row - patch.y) * patch.width + from - patch.x;

        target.set(patch.pixels.subarray(patchStart, patchStart + to - from), at + from - x);
      }
    }
  }
}

async function unpack(text: string): Promise<Uint8Array> {
  const compressed = Uint8Array.from(atob(text), (byte) => byte.charCodeAt(0));
  const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));

  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** What a picture shows: its opening, and each patched restart point's picture by the patch's name. */
interface StreetPictures {
  readonly opening: Panorama;
  readonly patched: ReadonlyMap<string, Panorama>;
}

async function readStreet(street: CompiledStreet): Promise<StreetPictures> {
  const { width, height } = street;
  const openingPixels = await unpack(street.opening);

  if (openingPixels.length !== width * height) {
    throw new Error('Invalid street picture size');
  }

  const patched = new Map<string, Panorama>();

  for (const [name, patch] of Object.entries(street.patches)) {
    const pixels = await unpack(patch.pixels);

    if (pixels.length !== patch.width * patch.height) {
      throw new Error('Invalid checkpoint patch size');
    }

    patched.set(name, new Panorama(width, height, openingPixels, { ...patch, pixels }));
  }

  return { opening: new Panorama(width, height, openingPixels), patched };
}

const pictures = new Map<string, StreetPictures>();

await Promise.all(
  streetArt.map(async (street) => {
    pictures.set(street.name, await readStreet(street));
  }),
);

/**
 * The panorama named `name`: its opening, or with the redrawn patch `patch` over it. Shared by
 * every street that draws it. A name or a patch it does not have is an error.
 */
export function getPanorama(name: string, patch?: string): Panorama {
  const found = pictures.get(name);
  const panorama = patch === undefined ? found?.opening : found?.patched.get(patch);

  if (!panorama) {
    throw new RangeError(
      patch === undefined ? `No panorama '${name}'` : `Panorama '${name}' has no patch '${patch}'`,
    );
  }

  return panorama;
}

/** The length of the picture named `name` in world columns: its width. */
export function panoramaLength(name: string): number {
  return getPanorama(name).width / COLUMN_PIXELS;
}

/** A panorama and the first world column of the checkpoint that shows it. */
export interface StreetEntry {
  readonly panorama: Panorama;
  readonly firstColumn: number;
}

/**
 * Paint one street line from `left` to `right` (pixels) in the picture: the backdrop first, then the
 * street's picture over the part of the line that has art. A line left of the art keeps the backdrop,
 * which holds what the screen showed before the street (the stage card), scrolled with the street.
 * The street itself is never kept: it is the picture at the camera's offset.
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

  copyPixels(buffers.backdrop, buffers.video, row + left, row + left, right - left);

  // Pixels before the entry's first column are not the street's yet.
  let x = Math.min(right, Math.max(left, firstColumn * Screen.tileSize - viewportLeft));
  const sourceRow = line - Screen.panelHeight;

  while (x < right) {
    const worldX = viewportLeft + x;
    const sourceX = panorama.sourceX(worldX);
    const run = Math.min(right - x, panorama.width - sourceX);

    panorama.copyRow(sourceRow, sourceX, run, buffers.video, row + x);
    x += run;
  }
}
