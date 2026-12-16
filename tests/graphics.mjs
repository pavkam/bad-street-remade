// The one graphics profile the game has (#1151: one look, one palette). The tests and replays still
// pass it to the game's constructors and index the recordings by it until the profile parameter leaves
// the game's signatures; this is the single place that names it.
export const GRAPHICS = 'ega';
export const PROFILES = [GRAPHICS];
