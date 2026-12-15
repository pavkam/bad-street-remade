import { defineCameraReplays } from './replays/camera-suite.mjs';

// Shard 1 of 2: split over files so node --test runs them in parallel.
defineCameraReplays(0, 2);
