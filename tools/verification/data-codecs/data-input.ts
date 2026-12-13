/** Extracted from the verified original. Regenerate explicitly with npm run extract:data. */
import type { DemoInput, KeyMapping } from './types.js';

export const KEY_MAPPINGS = [
  { scan: 76, mask: 16 },
  { scan: 28, mask: 16 },
  { scan: 77, mask: 8 },
  { scan: 75, mask: 4 },
  { scan: 80, mask: 2 },
  { scan: 72, mask: 1 },
] as const satisfies readonly KeyMapping[];
export const DEMO_INPUTS = [
  { controls: 8, duration: 6 },
  { controls: 8, duration: 6 },
  { controls: 8, duration: 6 },
  { controls: 4, duration: 5 },
  { controls: 1, duration: 255 },
  { controls: 9, duration: 255 },
  { controls: 2, duration: 5 },
  { controls: 17, duration: 255 },
  { controls: 17, duration: 255 },
  { controls: 17, duration: 255 },
  { controls: 17, duration: 255 },
  { controls: 24, duration: 255 },
  { controls: 24, duration: 255 },
  { controls: 20, duration: 255 },
  { controls: 20, duration: 255 },
  { controls: 20, duration: 255 },
] as const satisfies readonly DemoInput[];
