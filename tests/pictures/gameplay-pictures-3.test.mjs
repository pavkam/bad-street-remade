import { defineGameplayReplays } from '../replays/gameplay-suite.mjs';

// Shard 4 of 6 of the picture comparison: every tape in both profiles, every picture and speaker
// request. It runs with `npm run check:pictures`, not with `npm test`.
defineGameplayReplays(3, 6, { pictures: true });
