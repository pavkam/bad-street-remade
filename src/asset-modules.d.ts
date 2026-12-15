/* eslint-disable @typescript-eslint/consistent-type-imports -- an ambient module can only name a type of another file with import() */

type BuiltArtwork = import('./resources.js').BuiltArtwork;

type BuiltFamilyPictures = import('./resources.js').BuiltFamilyPictures;

declare module 'badstr:artwork' {
  /** Every picture the game ships, decoded when the game is built (tools/shipped-artwork.mjs). */
  const artwork: BuiltArtwork;

  export default artwork;
}

declare module 'badstr:pictures:*' {
  /** The pictures of a family's folder, decoded when the page is built (`pictureFolder` in tools/picture-folder.mjs). */
  const pictures: BuiltFamilyPictures;

  export default pictures;
}
