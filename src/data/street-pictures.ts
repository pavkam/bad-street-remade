import { requiredAt } from '../game/encoding.js';
import type { GraphicsProfile } from '../game/rendering/video-buffers.js';
import streetArt, { type CompiledStreet } from './compiled-street-art.js';

/** A rectangle of a street picture that a checkpoint redraws. */
interface PicturePatch {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8Array;
}

export interface StreetPicture {
  readonly width: number;
  readonly height: number;
  /** The visible RGBI palette index at a display pixel, x from the left and y from the top of the art. */
  pixelAt(x: number, y: number): number;
}

/** The opening panorama, optionally with one checkpoint rectangle redrawn over it. */
function streetPicture(
  width: number,
  height: number,
  opening: Uint8Array,
  patch?: PicturePatch,
): StreetPicture {
  return {
    width,
    height,
    pixelAt(x, y) {
      if (
        patch &&
        x >= patch.x &&
        x < patch.x + patch.width &&
        y >= patch.y &&
        y < patch.y + patch.height
      ) {
        return requiredAt(patch.pixels, (y - patch.y) * patch.width + x - patch.x);
      }

      return requiredAt(opening, y * width + x);
    },
  };
}

async function readProfile(
  street: CompiledStreet,
  profile: GraphicsProfile,
): Promise<readonly StreetPicture[]> {
  const { width, height } = street;
  const compressed = Uint8Array.from(atob(street.images[profile]), (byte) => byte.charCodeAt(0));
  const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  let next = width * height;
  const openingPixels = bytes.subarray(0, next);
  const opening = streetPicture(width, height, openingPixels);
  const entries = street.patches.map((patch) => {
    if (!patch) {
      return opening;
    }

    const pixels = bytes.subarray(next, next + patch.width * patch.height);

    next += pixels.length;

    return streetPicture(width, height, openingPixels, { ...patch, pixels });
  });

  if (next !== bytes.length) {
    throw new Error(`Invalid ${profile} street picture size`);
  }

  return entries;
}

const pictures = new Map<number, Readonly<Record<GraphicsProfile, readonly StreetPicture[]>>>();

await Promise.all(
  streetArt.map(async (street) => {
    const [cga, ega] = await Promise.all([readProfile(street, 'cga'), readProfile(street, 'ega')]);
    const entries = { cga, ega };

    for (const level of street.levels) {
      pictures.set(level, entries);
    }
  }),
);

export function getStreetPicture(
  level: number,
  checkpoint: number,
  profile: GraphicsProfile,
): StreetPicture | undefined {
  return pictures.get(level)?.[profile][checkpoint];
}
