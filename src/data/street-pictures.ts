import type { GraphicsProfile } from '../game/rendering/video-buffers.js';
import streetArt, { type CompiledStreet } from './compiled-street-art.js';

export interface StreetPicture {
  readonly width: number;
  readonly height: number;
  /** One visible RGBI palette index per display pixel, ordered left to right by scanline. */
  readonly pixels: Uint8Array;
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
  const opening = { width, height, pixels: bytes.subarray(0, next) };
  const entries = street.patches.map((patch) => {
    if (!patch) {
      return opening;
    }

    const pixels = opening.pixels.slice();

    for (let row = 0; row < patch.height; row++) {
      pixels.set(bytes.subarray(next, next + patch.width), (row + patch.y) * width + patch.x);
      next += patch.width;
    }

    return { width, height, pixels };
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
