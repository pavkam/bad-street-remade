// What the game's sound asks for where it departs from the original (approved by Alex on 2026-12-17). In the
// original a voice kept its pitch and its vibrato from one effect to the next, and a game began with the voices
// as a knockdown leaves them; in the game every effect starts afresh. The recorded requests stay in
// tests/audio-cues/requests.tsv; this table says what the game asks for instead.
export const APPROVED = '2026-12-17';

/**
 * The effects that let something of the one before be heard, a knockdown in the recordings: the selector, and
 * the first ticks in the original and in the game (voice/pitch, - for silence). The lift and the purse are as
 * recorded after these. In the recovery the tail of the knockdown sounded through the rest its first
 * voice begins with (0/4496, 0/4592); without it, the second voice (2 in the recordings) takes every turn until the first comes in.
 */
export const withoutLeftovers = {
  'lift-strike': { selector: 14, dos: '2/2864 0/4288 2/3276', now: '2/2864 2/3070 2/3276' },
  'granny-projectile': { selector: 18, dos: '0/6464 0/6416 0/6960', now: '0/6416 0/6416 0/6960' },
  recovery: {
    selector: 22,
    dos: '2/1072 0/4496 2/1456 0/4496 2/1840 0/4592 2/2224 2/2416 0/4592 0/4496 2/1088 0/3984 2/1152',
    now: '2/1072 2/1264 2/1456 2/1648 2/1840 2/2032 2/2224 2/2416 2/2608 - 0/4112 2/1120 0/4112',
  },
};

/**
 * The tape of the browser test (tests/browser-e2e/audio-controls.json) ends in a strike forward, which the
 * original does not let be heard: the time of each tone in microseconds, and its frequency in the
 * original and in the game. The tones are the sound's recorded ones (cue 7: pitches 6416, 1081 and 1063).
 */
export const strikeOnThePage = [
  { at: 18_000_000, dos: 110.28395453393748, now: 392.229408142873 },
  { at: 18_056_556, dos: 329.6292033519905, now: 66.08478650287495 },
  { at: 18_112_111, dos: 110.28395453393748, now: 392.229408142873 },
  { at: 18_167_667, dos: 329.6292033519905, now: 64.98439227803522 },
  { at: 18_223_222, dos: 98.05735203571825, now: 392.229408142873 },
  { at: 18_303_222, dos: 329.6292033519905, now: 66.08478650287495 },
];

/** The recorded events of the page as the game now gives them: unchanged, except for the strike. */
export function afterDeparture(events) {
  return events.map(([at, kind, value]) => {
    const departure = strikeOnThePage.find(
      (tone) => kind === 'tone' && tone.at === at && tone.dos === value,
    );

    return [at, kind, departure?.now ?? value];
  });
}
