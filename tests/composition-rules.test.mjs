import { defineCompositionRules } from './replays/composition-suite.mjs';

// Shard 1 of 3: split over files so node --test runs them in parallel.
defineCompositionRules(0, 3);
