/**
 * The cast as levels spawn it. A preset selects the starting health, entry and kind (`actorSpawns`
 * in actors/families.ts); several presets share a kind (MafiosoFromRight and MafiosoFromLeft are both a Mafioso, entering from the right and left edge), so
 * these numbers differ from EntityKind's.
 */
export enum SpawnPreset {
  Player = 0,
  MafiosoFromRight = 1,
  BasketBaller = 2,
  MafiosoBlade = 3,
  GorillaAttack = 4,
  GrannyFromRight = 5,
  Gorilla = 6,
  Bulldog = 7,
  KarateGuy = 8,
  GrannyPurse = 9,
  KarateHands = 10,
  Basketball = 11,
  MafiosoFromLeft = 12,
  GrannyFromLeft = 13,
  Fatty = 14,
  SpeechBubble = 15,
  Motorcyclist = 16,
  InvisibleScalper = 17,
  FlyingHeart = 18,
  InvisibleProjectile = 19,
  Scalper = 20,
  Bomb = 21,
}
