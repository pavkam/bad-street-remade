import { ScriptedClock } from '../../dist/testing/scripted-clock.js';

// Browser recordings label inputs by original update number. Round absolute deadlines so
// fractional milliseconds do not accumulate across sequences of Playwright timers.
export function replayClock() {
  const clock = new ScriptedClock();

  clock.advanceBrowser = (ticks) => {
    const start = Math.ceil(clock.readMilliseconds());

    clock.tick += ticks;

    return Math.ceil(clock.readMilliseconds()) - start;
  };

  return clock;
}
