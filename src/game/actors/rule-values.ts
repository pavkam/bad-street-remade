export const RECOVERY_START_TICKS = 31;
export const RECOVERY_RETRY_TICKS = 11;

/** Shared rules act on this actor’s authoritative state record; no callback tokens or maps. */
export const ACTOR_RULES = {
  pickupTurnHeight: 70,
  effectStartHeight: 143,
  heightStep: 32,
  maximumHealth: 10,
  shortRenderResponse: 5,
  /** Rows: an actor above this one is "below row twenty" (rows count down the screen). */
  highRowLimit: 20,
  /** What a vertical motion step restarts the actor's motion phase at. */
  restartedMotionPhase: 20,
  /** The renderer's response count after the player's side is set from an actor. */
  sideResponseRendererCount: 20,
  /** The sound sequence number an impact response plays; music resumes after it. */
  impactSoundSequence: 20,
  jumpMomentumStep: 65,
  longJumpThreshold: 195,
  impactRenderControl: 254,
  nearPlayerDistance: 45,
  mediumPlayerDistance: 33,
  attackButton: 16,
  centerBandStart: 40,
  centerBandEnd: 121,
  closePlayerDistance: 30,
  centerSideThreshold: 79,
  variantDistanceMargin: 8,
  wrapExitLimit: 37,
  despawnBandStart: 169,
  despawnBandEnd: 221,
  playerEffectOffset: 24,
  leftEntryLimit: 24,
  rightEntryPosition: 479,
  worldHalf: 256,
  horizontalControls: 12,
} as const;
