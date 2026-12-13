/** Identified characters, linked attacks and effects. Original numeric content IDs stay stable. */
export const EntityKind = {
  Player: 0,
  Mafioso: 1,
  BasketBaller: 2,
  MafiosoBlade: 3,
  Granny: 4,
  Gorilla: 5,
  Bulldog: 6,
  KarateGuy: 7,
  GorillaAttack: 8,
  GrannyPurse: 9,
  KarateHands: 10,
  Basketball: 11,
  Fatty: 12,
  SpeechBubble: 13,
  Motorcyclist: 14,
  InvisibleScalper: 15,
  FlyingHeart: 16,
  InvisibleProjectile: 17,
  Scalper: 18,
  Bomb: 19,
} as const;
export type EntityKind = (typeof EntityKind)[keyof typeof EntityKind];
