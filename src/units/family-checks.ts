import type { Bitmap } from '../rendering/drawing.js';
import { ActorKind } from './kinds.js';
import { RULE_GRID_UNITS } from './world.js';
import { SIZE_MEASURES } from './actor-size.js';
import { CombatantActor } from './enemies/fighter.js';
import type { Pose } from './shared/pose-sheet.js';
import type { InteractionId } from './interactions.js';
import { type ActorFamily, actorPoses, type FamilyKind, spriteFiles } from './families.js';
import { type ActorSheets, sheetsOf } from './cast.js';

/** The parts a fighter's shared reactions and walks show, which its sheet declares as reaction roles. */
const FIGHTER_ROLES = ['stance', 'walkSecond', 'walkThird', 'recoil', 'grounded', 'reel'] as const;

/**
 * A fighter (a `CombatantActor`) answers blows and walks off with the shared reactions, which show
 * the parts of the sheet it wears: a sheet missing one is refused when the game is built, not
 * when the first blow lands.
 *
 * `head` and `flinch` are not asked. The fatty's and the gorilla's sheets have none, so a kind that
 * lacks them still fails by name when the reaction that shows them runs.
 */
function checkFighterRoles(
  kind: ActorKind,
  { actor, sheet }: FamilyKind,
  sheets: ActorSheets,
): void {
  // A sheet number a family invents has no sheet here yet; its poses are checked where they load.
  const wearing = sheets.poses[sheet ?? kind];
  const declared: Readonly<Partial<Record<string, unknown>>> = wearing?.reactions ?? {};
  const missing = FIGHTER_ROLES.filter((role) => declared[role] === undefined);

  // The player answers blows with moves of its own, not the shared reactions.
  if (
    kind !== ActorKind.Player &&
    actor.prototype instanceof CombatantActor &&
    missing.length > 0
  ) {
    throw new RangeError(
      `Kind ${kind} is a fighter, whose shared reactions show the ${missing.join(', ')} poses of its sheet: state them as the third argument of poseSheet, or the three of its \`fighter\``,
    );
  }
}

/**
 * Rejects a set of families that cannot be told apart at run time, with a message naming what
 * clashes: a kind, a spawn or a hit claimed twice.
 */
export function checkFamilies(families: readonly ActorFamily[]): void {
  const sheets = sheetsOf(families);
  const kinds = new Set<ActorKind>();
  const spawnNames = new Set<string>();
  const hits = new Set<InteractionId>();

  for (const { kinds: own, spawns, hits: ownHits = {}, pictures = {} } of families) {
    checkPictures(own, pictures);

    for (const [kind, entry] of Object.entries(own)) {
      if (kinds.has(kind)) {
        throw new RangeError(`Kind ${kind} is registered by two families`);
      }

      checkFighterRoles(kind, entry, sheets);

      kinds.add(kind);
    }

    for (const name of Object.keys(spawns)) {
      if (spawnNames.has(name)) {
        throw new RangeError(`Spawn ${name} is registered by two families`);
      }

      spawnNames.add(name);
    }

    for (const [hit, reach] of Object.entries(ownHits)) {
      if (hits.has(hit)) {
        throw new RangeError(`Hit ${hit} is registered by two families`);
      }

      for (const [edge, units] of [
        ['near', reach.near],
        ['far', reach.far],
      ] as const) {
        if (units % RULE_GRID_UNITS !== 0) {
          throw new RangeError(
            `Hit ${hit}: the ${edge} of its reach is ${String(units)}, but positions move on a grid of ${String(RULE_GRID_UNITS)} units: write an even distance`,
          );
        }
      }

      hits.add(hit);
    }
  }
}

/**
 * The renderer draws a picture at the original's resolution (`artScale` 1) or twice it (2): a family
 * whose sheet states another is refused when the game is built, not at the first frame that shows it.
 * The rules play any scale identically, so `checkFamilies` accepts it.
 */
export function checkDrawable(families: readonly ActorFamily[]): void {
  for (const { kinds } of families) {
    for (const [kind, { poses }] of Object.entries(kinds)) {
      const scaled = Object.values<Pose>(poses?.poses ?? {}).find(
        ({ artScale }) => !DRAWN_ART_SCALES.includes(artScale),
      );

      if (scaled !== undefined) {
        throw new RangeError(
          `The pictures of ${kind} (${scaled.image ?? 'a pose'}) are drawn at artScale ${String(scaled.artScale)}; the renderer draws artScale 1 and 2`,
        );
      }
    }
  }
}

/** The picture resolutions the renderer draws. */
const DRAWN_ART_SCALES: readonly number[] = [1, 2];

/** The sheets of the shipped game, whose pictures the build reads (and refuses a pose without one). */
const shippedSheets: ReadonlySet<unknown> = new Set(Object.values(actorPoses));

/**
 * The pictures a family brings are exactly the ones its own sheets name: a pose whose picture is
 * missing, a picture no pose names, and a name a shipped picture already has are errors that say
 * which sheet and which file.
 */
function checkPictures(
  kinds: Readonly<Record<ActorKind, FamilyKind>>,
  pictures: Readonly<Record<string, Bitmap>>,
): void {
  const named = new Map<string, string>();
  const brought = Object.values(kinds).filter(({ poses }) => !shippedSheets.has(poses));

  for (const { poses } of brought) {
    for (const { image } of Object.values<{ image: string | undefined }>(poses?.poses ?? {})) {
      if (image !== undefined) {
        named.set(image, poses?.folder ?? '');
      }
    }
  }

  for (const { size, poses } of brought) {
    for (const [name, { image, drawn }] of Object.entries<Pose>(poses?.poses ?? {})) {
      if (image !== undefined && drawn.width > SIZE_MEASURES[size].width) {
        throw new RangeError(
          `The picture ${image} (pose ${name}) is ${String(drawn.width)} units wide, but the size of its kind holds ${String(SIZE_MEASURES[size].width)}`,
        );
      }
    }
  }

  for (const [image, folder] of named) {
    if (!(image in pictures)) {
      throw new RangeError(
        `Family sheet "${folder}" names the picture ${image}, which the family does not bring`,
      );
    }
  }

  for (const image of Object.keys(pictures)) {
    if (!named.has(image)) {
      throw new RangeError(
        `The family brings the picture ${image}, which no pose of its sheets names`,
      );
    }

    if (spriteFiles.includes(image)) {
      throw new RangeError(`The family's picture ${image} has the name of a shipped picture`);
    }
  }
}
