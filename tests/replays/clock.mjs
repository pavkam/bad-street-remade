// These tapes use the accepted 18 Hz browser profile. Round absolute deadlines so
// fractional milliseconds do not accumulate across sequences of Playwright timers.
export function replayClock() {
  let tick = 0;

  return {
    readTick: () => tick,
    async waitMilliseconds(ms) {
      if (ms === 0) {
        throw new Error('unexpected input wait');
      }
    },
    async waitForNextTick() {
      return ++tick;
    },
    advanceBrowser(ticks) {
      const start = Math.ceil((tick * 1000) / 18);

      tick += ticks;

      return Math.ceil((tick * 1000) / 18) - start;
    },
  };
}
