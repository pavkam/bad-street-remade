// Packs decoded pictures into one blob of pixel bytes and a small index, and serves them to esbuild
// as a module: `import pictures from '<module>'` is the index with a `data` field that is the blob
// (esbuild's binary loader embeds it), so no picture is decoded again in the page.

/** Collects the pixels of pictures into one blob. */
export class PicturePacker {
  #chunks = [];
  #length = 0;

  /**
   * Add a picture: its numbers, the colour (0xRRGGBB) each number names and the number that is a hole,
   * if any. The entry says its size, where its numbers are and the colours they use.
   */
  add({ width, height, pixels, colours, transparent }) {
    const offset = this.#length;
    let highest = 0;

    for (const number of pixels) {
      if (number !== transparent && number > highest) {
        highest = number;
      }
    }

    this.#chunks.push(pixels);
    this.#length += pixels.length;

    return {
      width,
      height,
      offset,
      colours: colours.slice(0, highest + 1),
      ...(transparent === undefined ? {} : { transparent }),
    };
  }

  /** The blob, for the module that serves it. */
  finish() {
    const data = new Uint8Array(this.#length);
    let at = 0;

    for (const chunk of this.#chunks) {
      data.set(chunk, at);
      at += chunk.length;
    }

    return { data };
  }
}

/**
 * An esbuild plugin that serves `module`: `load()` resolves to `{ data, fields }`, the blob and the
 * other fields (plain data, as JSON); the module's default export is the fields with `data` as a
 * Uint8Array.
 */
export function picturesModule(module, load) {
  const blob = `${module}:data`;
  const escaped = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let loaded;
  const once = () => (loaded ??= load());

  return {
    name: `pictures-${module}`,
    setup(builder) {
      builder.onResolve({ filter: new RegExp(`^${escaped(module)}$`) }, () => ({
        path: module,
        namespace: 'built-pictures',
      }));
      builder.onResolve({ filter: new RegExp(`^${escaped(blob)}$`) }, () => ({
        path: blob,
        namespace: 'built-pictures-data',
      }));
      builder.onLoad({ filter: /.*/, namespace: 'built-pictures' }, async (args) => {
        if (args.path !== module) {
          return undefined;
        }

        const { fields } = await once();

        return {
          contents: `import data from ${JSON.stringify(blob)};\nexport default { data, ...${JSON.stringify(fields)} };\n`,
          loader: 'js',
          resolveDir: '.',
        };
      });
      builder.onLoad({ filter: /.*/, namespace: 'built-pictures-data' }, async (args) => {
        if (args.path !== blob) {
          return undefined;
        }

        return { contents: (await once()).data, loader: 'binary' };
      });
    },
  };
}
