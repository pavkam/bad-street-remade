import compiled from './compiled-score.js';
import type { InstrumentDefinition } from './types.js';

export const INSTRUMENTS: readonly InstrumentDefinition[] = compiled.instruments;
