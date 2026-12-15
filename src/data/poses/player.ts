import { EntityKind } from '../../game/entities/kinds.js';
import { poseSheet } from './sheet.js';

/** The pose sheets of the Player (see `poseSheet` for the naming and ordering rules). */
export const playerPoses = {
  [EntityKind.Player]: poseSheet(
    'player',
    {
      WalkWide: {
        anchor: 22,
        hurt: { near: 4, far: 13, floor: 14, ceiling: 40 },
        drawn: { bearing: 0, width: 21, bottomInset: 0, height: 84 },
      },
      WalkUpright: {
        anchor: 22,
        hurt: { near: 8, far: 14, floor: 14, ceiling: 40 },
        drawn: { bearing: 4, width: 16, bottomInset: 0, height: 84 },
      },
      WalkFrontFoot: {
        anchor: 22,
        hurt: { near: 8, far: 14, floor: 14, ceiling: 40 },
        drawn: { bearing: 1, width: 23, bottomInset: 0, height: 84 },
      },
      WalkBent: {
        anchor: 22,
        hurt: { near: 7, far: 14, floor: 14, ceiling: 40 },
        drawn: { bearing: 4, width: 16, bottomInset: 0, height: 84 },
      },
      Ready: {
        anchor: 26,
        hurt: { near: 9, far: 16, floor: 14, ceiling: 40 },
        drawn: { bearing: 2, width: 20, bottomInset: 0, height: 84 },
      },
      ShortPunch: {
        anchor: 26,
        hurt: { near: 9, far: 17, floor: 14, ceiling: 39 },
        drawn: { bearing: 0, width: 36, bottomInset: 0, height: 82 },
      },
      Crouch: {
        anchor: 24,
        hurt: { near: 3, far: 21, floor: 3, ceiling: 18 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 42 },
      },
      JumpTucked: {
        anchor: 24,
        hurt: { near: 7, far: 16, floor: 38, ceiling: 58 },
        drawn: { bearing: 0, width: 24, bottomInset: 52, height: 74 },
      },
      FlyingKick: {
        anchor: 18,
        hurt: { near: 4, far: 13, floor: 37, ceiling: 61 },
        drawn: { bearing: 0, width: 36, bottomInset: 56, height: 70 },
      },
      StrikeExtended: {
        anchor: 26,
        hurt: { near: 10, far: 17, floor: 14, ceiling: 39 },
        drawn: { bearing: 0, width: 36, bottomInset: 0, height: 82 },
      },
      StrikeRecoil: {
        anchor: 36,
        hurt: { near: 3, far: 11, floor: 14, ceiling: 36 },
        drawn: { bearing: 0, width: 29, bottomInset: 0, height: 78 },
      },
      StrikeRaised: {
        anchor: 18,
        hurt: { near: 7, far: 14, floor: 14, ceiling: 39 },
        drawn: { bearing: 0, width: 19, bottomInset: 0, height: 84 },
      },
      GrabOverhead: {
        anchor: 18,
        hurt: { near: 5, far: 12, floor: 14, ceiling: 39 },
        drawn: { bearing: 0, width: 20, bottomInset: 0, height: 106 },
      },
      LiftOverhead: {
        anchor: 18,
        hurt: { near: 5, far: 12, floor: 14, ceiling: 39 },
        drawn: { bearing: 0, width: 20, bottomInset: 0, height: 106 },
      },
      JumpRaised: {
        anchor: 16,
        hurt: { near: 3, far: 10, floor: 16, ceiling: 39 },
        drawn: { bearing: 0, width: 24, bottomInset: 10, height: 74 },
      },
      LeapBent: {
        anchor: 20,
        hurt: { near: 5, far: 12, floor: 16, ceiling: 35 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 80 },
      },
      KneeRaised: {
        anchor: 22,
        hurt: { near: 3, far: 10, floor: 16, ceiling: 38 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 84 },
      },
      BentForward: {
        anchor: 26,
        hurt: { near: 7, far: 13, floor: 14, ceiling: 32 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 74 },
      },
      SweepGuard: {
        anchor: 18,
        hurt: { near: 4, far: 16, floor: 14, ceiling: 36 },
        drawn: { bearing: 0, width: 21, bottomInset: 0, height: 84 },
      },
      FallingBack: {
        anchor: 18,
        hurt: { near: 4, far: 12, floor: 14, ceiling: 35 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 78 },
      },
      FallingSeated: {
        anchor: 22,
        hurt: { near: 6, far: 14, floor: 14, ceiling: 34 },
        drawn: { bearing: 0, width: 23, bottomInset: 0, height: 76 },
      },
      Grounded: {
        anchor: 26,
        hurt: { near: 5, far: 18, floor: 3, ceiling: 11 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 26 },
      },
      GuardBent: {
        anchor: 36,
        hurt: { near: 19, far: 28, floor: 14, ceiling: 36 },
        drawn: { bearing: 13, width: 22, bottomInset: 0, height: 78 },
      },
      Squat: {
        anchor: 20,
        hurt: { near: 3, far: 11, floor: 15, ceiling: 35 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 76 },
      },
      ThrowReach: {
        anchor: 24,
        hurt: { near: 5, far: 16, floor: 12, ceiling: 29 },
        drawn: { bearing: 0, width: 31, bottomInset: 0, height: 64 },
      },
      ThrowExtend: {
        anchor: 24,
        hurt: { near: 5, far: 16, floor: 12, ceiling: 29 },
        drawn: { bearing: 0, width: 33, bottomInset: 0, height: 64 },
      },
      Rising: {
        anchor: 32,
        hurt: { near: 13, far: 23, floor: 14, ceiling: 39 },
        drawn: { bearing: 3, width: 21, bottomInset: 0, height: 84 },
      },
      KneeDrive: {
        anchor: 26,
        hurt: { near: 10, far: 16, floor: 14, ceiling: 38 },
        drawn: { bearing: 0, width: 35, bottomInset: 0, height: 82 },
      },
      OverheadReach: {
        anchor: 36,
        hurt: { near: 14, far: 20, floor: 14, ceiling: 38 },
        drawn: { bearing: 0, width: 23, bottomInset: 0, height: 108 },
      },
      AirPunch: {
        anchor: 24,
        hurt: { near: 5, far: 12, floor: 16, ceiling: 38 },
        drawn: { bearing: 0, width: 34, bottomInset: 0, height: 84 },
      },
      SideKick: {
        anchor: 18,
        hurt: { near: 7, far: 15, floor: 16, ceiling: 37 },
        drawn: { bearing: 0, width: 36, bottomInset: 0, height: 78 },
      },
      AlternatePunch: {
        anchor: 28,
        hurt: { near: 9, far: 15, floor: 16, ceiling: 23 },
        drawn: { bearing: 2, width: 33, bottomInset: 0, height: 82 },
      },
      SweepTurn: {
        anchor: 16,
        hurt: { near: 3, far: 10, floor: 15, ceiling: 37 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 72 },
      },
    },
    { JumpRaised: 'JumpTucked' },
  ),
};
