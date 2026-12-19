import { recordedName } from './names.mjs';

// The old pose identifiers occur in the recorded state and in the seeds that generate
// stand-in pixels. Keep both mappings independent of the order of the new poses.
const shorty = {
  WalkFeetTogether: 'WalkUpright',
  WalkLongStride: 'WalkWide',
  WalkFrontFootRaised: 'WalkForward',
  OpenCoatToDrop: 'OpenCoat',
};
const poses = {
  player: {
    WalkLongStride: 'WalkWide',
    WalkRearFootRaised: 'WalkUpright',
    WalkHeelFirst: 'WalkFrontFoot',
    WalkKneesBent: 'WalkBent',
    FightingStance: 'Ready',
    ComboFirstPunch: 'ShortPunch',
    ComboSecondPunch: 'AlternatePunch',
    DuckLow: 'Crouch',
    JumpKneesTucked: 'JumpTucked',
    JumpTakeoff: 'JumpRaised',
    JumpArmsBack: 'LeapBent',
    JumpKickLegExtended: 'FlyingKick',
    GrabArmsExtended: 'StrikeExtended',
    GrabLeanBack: 'StrikeRecoil',
    TurnBackToCamera: 'StrikeRaised',
    OverheadLiftBentArms: 'GrabOverhead',
    OverheadLiftStraightArms: 'LiftOverhead',
    TurningKneeStrike: 'KneeRaised',
    HeadbuttImpact: 'BentForward',
    SpinKickWindup: 'SweepGuard',
    SpinKickKneeRaised: 'GuardBent',
    SpinKickTurn: 'SweepTurn',
    SpinKickLegExtended: 'SideKick',
    KnockbackLeaning: 'FallingBack',
    KnockbackStumbling: 'FallingSeated',
    KnockdownFaceDown: 'Grounded',
    SlamCrouch: 'Squat',
    LowGrabHandsOpen: 'ThrowReach',
    LowGrabHandsClosed: 'ThrowExtend',
    RisingLowBlowKneeBent: 'Rising',
    KneeDriveArmsBent: 'KneeDrive',
    TwoHandedPunchWindup: 'OverheadReach',
    TwoHandedPunchLunge: 'AirPunch',
  },
  thug: {
    WalkLongStride: 'WalkWide',
    WalkFeetTogether: 'WalkUpright',
    WalkFrontFootRaised: 'WalkStep',
    KnifeThrustBentArm: 'KnifeForward',
    RecoilKneeRaised: 'KneeRaised',
    KnockdownFaceDown: 'Grounded',
    KnockbackSeated: 'FallingSeated',
    KnifeHeldUpright: 'BladeRaised',
    SlamHeadOnly: 'Head',
    FlinchKnifeAtHip: 'KnifeLow',
    KnifeThrustStraightArm: 'KnifeRetracted',
    KnifeSwingWindup: 'BladeOverhead',
    KnifeSwingFollowThrough: 'StrikeRecover',
  },
  dribbler: {
    DribbleBallByKnee: 'DribbleAtHip',
    DribbleBallAtWaist: 'DribbleRaised',
    DribbleBallByShin: 'DribbleMid',
    DribbleBallOnGround: 'DribbleLow',
    RecoilLeaningBack: 'Upright',
    KnockdownOnBack: 'Grounded',
    KnockbackLeaningBack: 'SideOn',
    ThrowBallWindup: 'BallRaised',
    SlamHeadOnly: 'Head',
    ThrowBallFollowThrough: 'RaisedKnee',
  },
  granny: {
    WalkLongStride: 'WalkWide',
    WalkFeetTogether: 'WalkUpright',
    WalkReturnStride: 'StepForward',
    WalkReturnFeetTogether: 'FeetTogether',
    RecoilHunched: 'LeanForward',
    KnockdownFaceDown: 'Grounded',
    KnockbackSeated: 'Seated',
    PurseSwingForward: 'PurseRaised',
    SlamHeadOnly: 'Head',
    PurseSwingBack: 'PurseDrawn',
  },
  gorilla: {
    WalkKnucklesDown: 'KnuckleStand',
    WalkFrontArmDown: 'WalkBent',
    WalkRearArmDown: 'WalkTall',
    JumpKneesTucked: 'LeapTucked',
    JumpArmsBack: 'LeapExtended',
    JumpLanding: 'Landing',
    KnockdownCurled: 'Grounded',
    PunchWindup: 'ArmDrawn',
    PunchStraight: 'SwingLevel',
    PunchFollowThrough: 'ArmExtended',
  },
  bulldog: {
    HopCrouched: 'SitWide',
    HopUpright: 'SitUpright',
    WalkCrouched: 'CrouchWide',
    WalkUpright: 'CrouchUpright',
    LeapingBite: 'Leap',
    KnockdownOnBack: 'Grounded',
    BarkMouthOpen: 'Bark',
    TurnCrouched: 'CrouchTurn',
    TurnFacingFront: 'FaceFront',
  },
  'black-belt': {
    RollSideways: 'RollSide',
    RollHeadDown: 'RollTucked',
    RollFeetForward: 'RollFront',
    GuardFistsRaised: 'Standing',
    KnockdownOnBack: 'Grounded',
    RollKneesTucked: 'ThrowCrouch',
    PunchUpward: 'DiagonalBlast',
    PunchStraight: 'HorizontalBlast',
    PunchWindup: 'Strike',
  },
  bruiser: {
    WalkLongStride: 'WalkWide',
    WalkFeetTogether: 'WalkUpright',
    WalkFrontFootRaised: 'WalkForward',
    WalkKneesBent: 'WalkBent',
    BellyChargeWindup: 'StrikeReady',
    KnockdownFaceDown: 'Grounded',
    BellyChargeImpact: 'BellyStrike',
  },
  biker: {
    RideLeaningForward: 'RideForward',
    RideLowOverHandlebars: 'RideCrouched',
    CrashArmsRaised: 'ImpactRaised',
    CrashLeaningBack: 'ImpactRecoil',
  },
  shorty,
  'invisible-projectile': {
    ShortyFeetTogether: 'ScalperUpright',
    ShortyLongStride: 'ScalperWide',
  },
  'speech-bubble': {
    BubbleExclamation: 'Exclamation',
    BubbleNiceDog: 'NiceDog',
    BubbleBrute: 'Brute',
    BikerCrouched: 'RiderCrouched',
  },
  banana: {
    ThrownBanana: 'Banana',
  },
  basketball: {
    ThrownBasketball: 'Ball',
  },
  'granny-purse': {
    ThrownPurse: 'Purse',
  },
  bomb: {
    BombFuseLong: 'FuseFirst',
    BombFuseShort: 'FuseSecond',
    BombExplosion: 'Explosion',
  },
  'flying-heart': {
    HeartWingsUp: 'Winged',
    HeartWingsDown: 'Heart',
    HeartCollected: 'Burst',
  },
  fightCloud: {
    LimbOutLeft: 'LimbLeft',
    LimbOutRight: 'LimbRight',
    LimbOutBelow: 'LimbBelow',
    LimbOutAbove: 'LimbTop',
  },
  'invisible-shorty': shorty,
};

/** The identifier of this pose in the saved unit traces. */
export function recordedPose(sheet, name) {
  return poses[sheet]?.[name] ?? name;
}

function filename(name) {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

// Thrown items, drops and balloons used to have separate sprite directories.
const owners = {
  banana: 'gorilla',
  basketball: 'dribbler',
  'granny-purse': 'granny',
  'flying-heart': 'shorty',
  bomb: 'shorty',
  'speech-bubble': 'granny',
};

const pictures = new Map();

for (const [sheet, names] of Object.entries(poses)) {
  const folder = filename(sheet);

  for (const [pose, original] of Object.entries(names)) {
    const owner = pose === 'BubbleNiceDog' ? 'bulldog' : (owners[sheet] ?? folder);

    pictures.set(`${owner}/${filename(pose)}`, `${recordedName(folder)}/${filename(original)}`);
  }
}

/** The former picture name used by recording hashes and stand-in artwork. */
export function recordedPicture(image) {
  return pictures.get(image) ?? image;
}
