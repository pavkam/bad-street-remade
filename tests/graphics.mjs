// The DOS recordings and the fixtures made from them hold both original graphics modes, keyed by
// profile. The game has one look now (#1151: one palette, no CGA), so the tests read the EGA half, the
// one whose colours the game shows; this is the single place that names it.
export const RECORDED_HALF = 'ega';
