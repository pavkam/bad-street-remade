/**
 * The cast as levels spawn it. A preset selects the starting health, entry and kind (`actorSpawns`
 * in actors/families.ts); several presets share a kind (MafiosoFromRight and MafiosoFromLeft are both a Mafioso, entering from the right and left edge), so
 * a preset's name differs from its kind's.
 */
export enum SpawnPreset {
  Player = 'player',
  MafiosoFromRight = 'mafioso-from-right',
  BasketBaller = 'basket-baller',
  MafiosoBlade = 'mafioso-blade',
  GorillaAttack = 'gorilla-attack',
  GrannyFromRight = 'granny-from-right',
  Gorilla = 'gorilla',
  Bulldog = 'bulldog',
  KarateGuy = 'karate-guy',
  GrannyPurse = 'granny-purse',
  KarateHands = 'karate-hands',
  Basketball = 'basketball',
  MafiosoFromLeft = 'mafioso-from-left',
  GrannyFromLeft = 'granny-from-left',
  Fatty = 'fatty',
  SpeechBubble = 'speech-bubble',
  Motorcyclist = 'motorcyclist',
  InvisibleScalper = 'invisible-scalper',
  FlyingHeart = 'flying-heart',
  InvisibleProjectile = 'invisible-projectile',
  Scalper = 'scalper',
  Bomb = 'bomb',
}
