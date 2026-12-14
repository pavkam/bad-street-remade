/** An actor's direction byte is its horizontal step sign: 0 steps right, 255 (-1 as a byte) left. */
export const ActorDirection = { Right: 0, Left: 255 } as const;
export const RECOVERY_START_TICKS = 31;
export const RECOVERY_RETRY_TICKS = 11;

/** Shared rules act on this actor’s authoritative state record; no callback tokens or maps. */
export const ACTOR_RULES = {
  pickupTurnHeight: 70,
  effectStartHeight: 143,
  heightStep: 32,
  maximumHealth: 10,
  shortRenderResponse: 5,
  impactResponseFrames: 20,
  jumpMomentumStep: 65,
  longJumpThreshold: 195,
  impactRenderControl: 254,
  nearPlayerDistance: 45,
  mediumPlayerDistance: 33,
  heightPhaseChoices: 4,
  attackButton: 16,
  centerBandStart: 40,
  centerBandEnd: 121,
  closePlayerDistance: 30,
  centerSideThreshold: 79,
  variantDistanceMargin: 8,
  wrapExitLimit: 37,
  assetActionOverride: 129,
  assetEffectOverride: 135,
  despawnBandStart: 169,
  despawnBandEnd: 221,
  playerEffectOffset: 24,
  leftEntryLimit: 24,
  rightEntryPosition: 479,
  worldHalf: 256,
  horizontalControls: 12,
} as const;
