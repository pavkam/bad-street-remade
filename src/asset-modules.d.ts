/* eslint-disable @typescript-eslint/consistent-type-imports -- an ambient module can only name a type of another file with import() */

type BuiltArtwork = import('./rendering/artwork.js').BuiltArtwork;

type BuiltFamilyPictures = import('./rendering/drawing.js').BuiltFamilyPictures;

type BuiltSounds = import('./audio/cue-book.js').BuiltSounds;

declare module '*.png' {
  /** A picture file, imported: decoded when the game is built (`pngImport` in tools/build/png-import.mjs). */
  const picture: import('./rendering/panorama.js').PanoramaPicture;

  export default picture;
}

declare module 'badstr:artwork' {
  /** Every picture the game ships, decoded when the game is built (tools/build/shipped-artwork.mjs). */
  const artwork: BuiltArtwork;

  export default artwork;
}

declare module 'badstr:pictures:*' {
  /** The pictures of a family's folder, decoded when the page is built (`pictureFolder` in tools/build/picture-folder.mjs). */
  const pictures: BuiltFamilyPictures;

  export default pictures;
}

declare module 'badstr:sounds:*' {
  /** The cues and instruments of a family's folder, compiled when the page is built (`soundFolder` in tools/build/sound-folder.mjs). */
  const sounds: BuiltSounds;

  export default sounds;
}
