/**
 * Every sound cue by name: the name of its score file (`assets/music/extra-life.score`) and its
 * place in the order of cues. Actors request a cue by name; the place decides whether a request replaces the
 * cue that is playing (see `CUES_WEAKEST_FIRST`). Silence has no score and the lowest place, so a request
 * for it never replaces the cue that is playing.
 *
 * The original's cue table holds three more that nothing requests; they are test evidence only
 * (`tests/audio-cues/unreachable-cues/`).
 */
export const SoundCueId = {
  Silence: 'silence',
  StreetTheme: 'street-theme',
  HeldStrikeFinale: 'held-strike-finale',
  BulldogAttack: 'bulldog-attack',
  ExtraLife: 'extra-life',
  GrannyTurn: 'granny-turn',
  ForwardStrike: 'forward-strike',
  LowHit: 'low-hit',
  SpinningHit: 'spinning-hit',
  MafiosoMiddleStrike: 'mafioso-middle-strike',
  Jump: 'jump',
  Landing: 'landing',
  LiftStrike: 'lift-strike',
  Punch: 'punch',
  MafiosoOuterStrike: 'mafioso-outer-strike',
  Knockback: 'knockback',
  GrannyProjectile: 'granny-projectile',
  HeldStrike: 'held-strike',
  FuseImpact: 'fuse-impact',
  Recovery: 'recovery',
  Knockdown: 'knockdown',
} as const;
/** The name of a cue: a shipped one (the constants above) or one a family brings (cue-book.ts). */
export type SoundCueId = string;

/**
 * Which cue wins over which, as one list: the groups from the weakest to the strongest, the cues of a group
 * equal. A request replaces the cue playing only when its group comes later in this list, so an equal cue
 * does not interrupt, the street theme yields to everything and silence to nothing. A cue is placed by
 * naming it in the group it sounds "like": a new cue that belongs with the knockdown goes into its group.
 * Every cue needs a place and only one: loading this module fails otherwise.
 */
const CUES_WEAKEST_FIRST = [
  // The theme and the effects that are never contested.
  [
    SoundCueId.Silence,
    SoundCueId.StreetTheme,
    SoundCueId.ForwardStrike,
    SoundCueId.Punch,
    SoundCueId.Knockback,
  ],
  // Footfalls: a turn or a landing is heard only over the theme.
  [SoundCueId.GrannyTurn, SoundCueId.Landing],
  [SoundCueId.LiftStrike],
  // The mafioso's strikes.
  [SoundCueId.MafiosoMiddleStrike, SoundCueId.MafiosoOuterStrike],
  [SoundCueId.Jump],
  // The extra-life fanfare and the granny's projectile.
  [SoundCueId.ExtraLife, SoundCueId.GrannyProjectile],
  [SoundCueId.BulldogAttack],
  // Heavy hits.
  [SoundCueId.LowHit, SoundCueId.SpinningHit],
  [SoundCueId.HeldStrike],
  // Fuse impacts and recoveries cut across the held strike.
  [SoundCueId.FuseImpact, SoundCueId.Recovery],
  // The finale and the knockdown override everything.
  [SoundCueId.HeldStrikeFinale, SoundCueId.Knockdown],
] as const;

/** The place of each cue in the list (0 is the weakest group): what a request is compared by. */
export const CUE_PRIORITIES: Readonly<Record<string, number>> = placesOf(CUES_WEAKEST_FIRST);

function placesOf(groups: readonly (readonly SoundCueId[])[]): Record<string, number> {
  const places = new Map<SoundCueId, number>();

  groups.forEach((group, place) => {
    for (const cue of group) {
      if (places.has(cue)) {
        throw new Error(`The cue ${cue} has two places`);
      }

      places.set(cue, place);
    }
  });

  for (const cue of Object.values(SoundCueId)) {
    if (!places.has(cue)) {
      throw new Error(`The cue ${cue} has no place in the order of cues`);
    }
  }

  return Object.fromEntries(places);
}
