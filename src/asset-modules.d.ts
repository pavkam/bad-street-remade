declare module '*.bmp' {
  const dataUrl: string;

  export default dataUrl;
}

declare module 'badstr:actor-artwork' {
  /** Every pose's embedded picture, by the pose's image name (`player/walk-wide.bmp`). */
  const images: Readonly<Record<string, string>>;

  export default images;
}
