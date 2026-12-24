import { gzipSync } from 'node:zlib';

/** Write canvas bytes in RGBA order so the build and the page can use different byte orders. */
export function pictureOf({ width, height, pixels, palette, transparent }) {
  const rgba = new Uint8Array(pixels.length * 4);

  for (const [at, index] of pixels.entries()) {
    if (index === transparent) {
      continue;
    }

    const rgb = palette[index];

    rgba[at * 4] = rgb >>> 16;
    rgba[at * 4 + 1] = rgb >>> 8;
    rgba[at * 4 + 2] = rgb;
    rgba[at * 4 + 3] = 255;
  }

  return { width, height, pixels: new Uint32Array(rgba.buffer) };
}

/**
 * Emit the imported value with all its pictures sharing a single compressed block of RGBA bytes.
 * At import the platform inflates the block once. Each picture is a view into it.
 */
export function pictureModule(value) {
  const chunks = [];
  let offset = 0;

  function source(item) {
    if (item?.pixels instanceof Uint32Array) {
      const { width, height, pixels, name } = item;
      const start = offset;

      chunks.push(Buffer.from(pixels.buffer, pixels.byteOffset, pixels.byteLength));
      offset += pixels.byteLength;

      const data = `new Uint32Array(buffer, ${start}, ${pixels.length})`;

      const solid = pixels.includes(0) ? undefined : true;

      return `image({ ...${JSON.stringify({ width, height, name, solid })}, pixels: ${data} })`;
    }

    if (item instanceof Map) {
      return `new Map(${source([...item])})`;
    }

    if (Array.isArray(item)) {
      return `[${item.map(source).join(',')}]`;
    }

    if (typeof item === 'object' && item !== null) {
      const fields = Object.entries(item).map(
        ([key, field]) => `[${JSON.stringify(key)}]:${source(field)}`,
      );

      return `{${fields.join(',')}}`;
    }

    return JSON.stringify(item);
  }

  const expression = source(value);
  const bytes = gzipSync(Buffer.concat(chunks)).toString('base64');

  return `
    import { image } from 'badstr/rendering/index.js';
    const compressed = Uint8Array.from(atob('${bytes}'), c => c.charCodeAt(0));
    const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
    const buffer = await new Response(stream).arrayBuffer();
    export default ${expression};
  `;
}
