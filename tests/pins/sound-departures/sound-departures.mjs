// What the effects ask for when they are the first of a game, where that departs from the original (approved by
// Alex on 2026-12-17). The original begins with the voices of the effects as a knockdown leaves them, and the
// game with them at rest. A voice keeps its pitch and its vibrato from one effect to the next, so later effects
// may differ too, until one sets them anew. The recorded requests stay in tests/audio-cues/requests.tsv;
// this table says what the game asks for instead.
export const APPROVED = '2026-12-17';

/** Each effect: its selector, and its first eight ticks in the original and in the game (voice/pitch, - for silence). */
export const firstEffects = {
  'held-strike-finale': {
    selector: 2,
    dos: '2/4816 0/12832 2/4872 0/9152 2/4768 0/9152 2/4632 0/10992',
    now: '2/4816 0/12832 2/4792 0/9152 2/4768 0/9152 2/4632 0/10992',
  },
  'bulldog-attack': {
    selector: 3,
    dos: '2/802 0/936 0/912 - - - - -',
    now: '2/802 0/912 0/1232 0/1060 - - - -',
  },
  'low-hit': {
    selector: 8,
    dos: '2/6416 0/936 2/6416 0/960 2/6416 0/984 2/6416 0/1008',
    now: '2/6416 0/912 2/6416 0/912 2/6416 0/912 2/6416 0/912',
  },
  'spinning-hit': {
    selector: 9,
    dos: '2/1604 0/936 2/1604 0/960 2/1604 0/984 0/1156 0/1156',
    now: '2/1604 0/912 2/1604 0/912 2/1604 0/912 0/1084 0/1084',
  },
  'mafioso-middle-strike': {
    selector: 10,
    dos: '2/15519 2/18592 2/25248 2/21920 2/18592 2/15264 2/15519 2/15009',
    now: '2/15519 2/18082 2/25248 2/21410 2/18592 2/15009 2/15519 2/15009',
  },
  'lift-strike': {
    selector: 14,
    dos: '2/2864 0/4288 2/3276 2/2974 2/2672 2/2878 2/3084 2/2782',
    now: '2/2864 2/3070 2/2768 2/2466 2/2672 2/2878 2/2576 2/2274',
  },
  'granny-projectile': {
    selector: 18,
    dos: '0/6464 0/6416 0/6960 0/8048 0/9136 0/9544 0/9272 0/9000',
    now: '0/6416 0/6416 0/6960 0/8048 0/9136 0/9544 0/9272 0/9000',
  },
  recovery: {
    selector: 22,
    dos: '2/1072 0/4496 2/1456 0/4496 2/1840 0/4592 2/2224 2/2416',
    now: '2/1072 2/1264 2/1456 2/1648 2/1840 2/2032 2/2224 2/2416',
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
