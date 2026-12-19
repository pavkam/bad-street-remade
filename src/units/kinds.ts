/**
 * The kinds of the shipped cast: identified characters, linked attacks and effects. A kind is its
 * name; a game's own family brings another name (`UnitKind` is any name).
 */
export const UnitKind = {
  Player: 'player',
  Mafioso: 'mafioso',
  BasketBaller: 'basket-baller',
  Granny: 'granny',
  Gorilla: 'gorilla',
  Bulldog: 'bulldog',
  KarateGuy: 'karate-guy',
  Banana: 'banana',
  GrannyPurse: 'granny-purse',
  Basketball: 'basketball',
  Fatty: 'fatty',
  SpeechBubble: 'speech-bubble',
  Motorcyclist: 'motorcyclist',
  InvisibleScalper: 'invisible-scalper',
  FlyingHeart: 'flying-heart',
  InvisibleProjectile: 'invisible-projectile',
  Scalper: 'scalper',
  Bomb: 'bomb',
} as const;
export type UnitKind = string;
