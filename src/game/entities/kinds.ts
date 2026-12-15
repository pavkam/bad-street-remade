/**
 * The kinds of the shipped cast: identified characters, linked attacks and effects. A kind is its
 * name; a game's own family brings another name (`EntityKind` is any name).
 */
export const EntityKind = {
  Player: 'player',
  Mafioso: 'mafioso',
  BasketBaller: 'basket-baller',
  MafiosoBlade: 'mafioso-blade',
  Granny: 'granny',
  Gorilla: 'gorilla',
  Bulldog: 'bulldog',
  KarateGuy: 'karate-guy',
  GorillaAttack: 'gorilla-attack',
  GrannyPurse: 'granny-purse',
  KarateHands: 'karate-hands',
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
export type EntityKind = string;

/** The kinds the shipped game has. */
export type ShippedKind = (typeof EntityKind)[keyof typeof EntityKind];
