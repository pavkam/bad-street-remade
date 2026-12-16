// The DOS recordings and the fixtures made from them hold both original graphics modes, keyed by
// profile. The game has one look now (#1151: one palette, no CGA), so the tests read one half, for what
// the original did in it (state, random draws, clock, how long a screen stays) and not for how it looked;
// this is the single place that names it.
export const RECORDED_HALF = 'ega';
