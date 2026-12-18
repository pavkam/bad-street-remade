/* eslint-disable @typescript-eslint/consistent-type-imports -- an ambient module can only name a type of another file with import() */

declare module '*.png' {
  /** A picture file, imported: decoded when the game is built (`pngImport` in tools/build/png-import.mjs). */
  const picture: import('./streets/panorama.js').PanoramaPicture;

  export default picture;
}

declare module 'badstr:pictures:*' {
  /** The pictures of a family's folder, decoded when the page is built (`pictureFolder` in tools/build/picture-folder.mjs). */
  const pictures: Readonly<Record<string, import('./rendering/index.js').Picture>>;

  export default pictures;
}
