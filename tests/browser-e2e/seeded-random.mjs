/**
 * A stand-in for Math.random that gives the same numbers every time. The page gets it as source text
 * (openGame in page.mjs), so it uses nothing from outside.
 */
export function seededRandom() {
  let state = 0xbad5;

  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;

    return state / 0x1_0000_0000;
  };
}
