declare module '*.bmp' {
  const dataUrl: string;

  export default dataUrl;
}

declare module 'badstr:actor-artwork' {
  const images: readonly string[];

  export default images;
}
