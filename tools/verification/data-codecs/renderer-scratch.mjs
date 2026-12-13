// The ownership loop, sprite cache, motion and background routines shared these bytes.
// The original image and its oversized definition tables can still read them.
export const originalRendererScratch = [
  { field: 'assetColumns', address: 0x2a5e, width: 1, initial: 0 },
  { field: 'assetRow', address: 0x2a5f, width: 1, initial: 0 },
  { field: 'assetColumn', address: 0x2a60, width: 1, initial: 0 },
  { field: 'assetParameter', address: 0x2a61, width: 1, initial: 0x8a },
  { field: 'spriteBank', address: 0x3075, width: 2, initial: 0 },
  { field: 'tileIndex', address: 0x7540, width: 2, initial: 0 },
  { field: 'sourceOrOverlay', address: 0x7544, width: 2, initial: 0 },
  { field: 'descriptorPointer', address: 0x7546, width: 2, initial: 0 },
  { field: 'tileCursor', address: 0x7548, width: 2, initial: 0 },
  { field: 'cursorCopy', address: 0x754a, width: 2, initial: 0 },
  { field: 'temporaryValues', address: 0x754c, width: 4, initial: [0, 0, 0, 0] },
  { field: 'motionCalculation', address: 0x7560, width: 2, initial: 0 },
  { field: 'savedScore', address: 0x7859, width: 3, initial: [0, 0, 0] },
];

export function createOriginalRendererScratch() {
  return Object.fromEntries(
    originalRendererScratch.map(({ field, initial }) => [field, structuredClone(initial)]),
  );
}
