import { defineGameplayReplays } from './replays/gameplay-suite.mjs';

// Shard 5 of 6: the replays are split over files so node --test runs them in parallel.
defineGameplayReplays(4, 6);
