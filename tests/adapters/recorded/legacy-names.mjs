import { UnitKind } from '../../../dist/units/kinds.js';

/**
 * The moves the game no longer has, by family, built from the game's own pieces: three player tables
 * (and routines) that no input or table selected (docs/evidence/removed-actor-routines.md, "Player moves kept
 * only for research"). The cue catalog lists them as requesters of the punch cue.
 */
export async function removedMoves() {
  const { step } = await import('../../../dist/units/shared/frames.js');
  const { unitPoses } = await import('../../../dist/units/families.js');
  const poses = unitPoses[UnitKind.Player].poses;
  const settle = step(poses.Ready, { ground: true, stop: true });

  return {
    player: [
      [
        'shortPunch',
        {
          strikeCue: 'punch',
          strike: step(poses.ShortPunch),
          hit: { definition: 'knockdown', anchor: 44 },
          followThrough: step(poses.ShortPunch, { hold: 3 }),
          settle,
        },
      ],
      [
        'alternatePunch',
        {
          strikeCue: 'punch',
          strike: step(poses.AlternatePunch),
          hit: { definition: 'knockdown', anchor: 44 },
          followThrough: step(poses.AlternatePunch, { hold: 3 }),
          settle,
        },
      ],
      [
        'shortStrike',
        {
          lungeShift: 4,
          lunge: step(poses.StrikeExtended, { hold: 2 }),
          recoilShift: -20,
          recoil: step(poses.StrikeRecoil, { hold: 2 }),
          recoverShift: 16,
          recover: step(poses.Ready),
        },
      ],
    ],
  };
}
