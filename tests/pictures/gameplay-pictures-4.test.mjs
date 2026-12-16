import { defineGameplayReplays } from '../replays/gameplay-suite.mjs';

// Shard 5 of 6 of the picture comparison: every tape in both profiles, every picture and speaker
// request. It runs with `npm run check:pictures`, not with `npm test`.
defineGameplayReplays(4, 6, { pictures: true });
