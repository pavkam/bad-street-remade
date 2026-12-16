import type { ActorSpawn } from '../entities/entry.js';
import type { IndexedBitmap } from '../../resources.js';
import { EntityKind } from '../entities/kinds.js';
import { RULE_GRID_UNITS } from '../world/projection.js';
import { SIZE_MEASURES } from '../entities/street-room.js';
import { CombatantActor } from './combatant.js';
import { type ActorSheets, spriteFiles } from './sheets.js';
import type { Pose } from './shared/pose-sheet.js';
import { knownNamesOf, SHIPPED_NAMES } from './names.js';
import score from '../audio/compiled-score.js';
import { CUE_PRIORITIES, SoundCueId } from '../audio/sound-cues.js';
import type { InteractionId } from './interactions.js';
import type { ActorFamily, ActorKind } from './families.js';
import { sheetsOf } from './family-tables.js';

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
  kind: EntityKind,
  { actor, sheet }: ActorKind,
  sheets: ActorSheets,
): void {
  // A sheet number a family invents has no sheet here yet; its poses are checked where they load.
  const wearing = sheets.poses[sheet ?? kind];
  const declared: Readonly<Partial<Record<string, unknown>>> = wearing?.reactions ?? {};
  const missing = FIGHTER_ROLES.filter((role) => declared[role] === undefined);

  // The player answers blows with moves of its own, not the shared reactions.
  if (
    kind !== EntityKind.Player &&
    actor.prototype instanceof CombatantActor &&
    missing.length > 0
  ) {
    throw new RangeError(
      `Entity kind ${kind} is a fighter, whose shared reactions show the ${missing.join(', ')} poses of its sheet: state them as the third argument of poseSheet, or the three of its \`fighter\``,
    );
  }
}

/**
 * Rejects a set of families that cannot be told apart at run time, with a message naming what
 * clashes: a kind, a spawn preset or a hit claimed twice, a spawn object registered under two
 * presets (a scenario finds its preset by that object).
 */
export function checkFamilies(families: readonly ActorFamily[]): void {
  const sheets = sheetsOf(families);
  const kinds = new Set<EntityKind>();
  const presets = new Map<string, ActorSpawn>();
  const presetOfSpawn = new Map<ActorSpawn, string>();
  const hits = new Set<InteractionId>();
  const declared = new Map<string, string>();
  const cues = new Set<string>();
  const instruments = new Set<string>();

  for (const family of families) {
    checkDeclaredNames(family, declared);
    checkSounds(family, cues, instruments);
  }

  const impacts = knownNamesOf(families).impacts;

  for (const { kinds: own, spawns, hits: ownHits = {}, pictures = {} } of families) {
    checkPictures(own, pictures);

    for (const [kind, entry] of Object.entries(own)) {
      if (kinds.has(kind)) {
        throw new RangeError(`Entity kind ${kind} is registered by two families`);
      }

      checkFighterRoles(kind, entry, sheets);

      kinds.add(kind);
    }

    for (const [preset, spawn] of Object.entries(spawns)) {
      const other = presetOfSpawn.get(spawn);

      if (presets.has(preset)) {
        throw new RangeError(`Spawn preset ${preset} is registered by two families`);
      }

      if (other !== undefined) {
        throw new RangeError(
          `One spawn object is registered as presets ${other} and ${preset}; give each preset its own, as a scenario finds the preset by the object`,
        );
      }

      presets.set(preset, spawn);
      presetOfSpawn.set(spawn, preset);
    }

    for (const [hit, reach] of Object.entries(ownHits)) {
      const { impact } = reach;

      if (hits.has(hit)) {
        throw new RangeError(`Hit ${hit} is registered by two families`);
      }

      if (!impacts.has(impact)) {
        throw new RangeError(
          `Hit ${hit} of the family of ${kindsOf(own)} asks for the impact '${impact}', which is not an Impact and which no family declares in names.impacts`,
        );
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
 * The renderer draws pictures at the shipped resolution only (`artScale` 1): a family whose sheet
 * states another is refused when the game is built, not at the first frame that shows it. The rules
 * play any scale identically, so `checkFamilies` accepts it.
 */
export function checkDrawable(families: readonly ActorFamily[]): void {
  for (const { kinds } of families) {
    for (const [kind, { poses }] of Object.entries(kinds)) {
      const scaled = Object.values<Pose>(poses?.poses ?? {}).find(({ artScale }) => artScale !== 1);

      if (scaled !== undefined) {
        throw new RangeError(
          `The pictures of ${kind} (${scaled.image ?? 'a pose'}) are drawn at artScale ${String(scaled.artScale)}; the renderer draws only artScale 1 yet`,
        );
      }
    }
  }
}

/** A family's cue is not a shipped cue or another family's, and is placed like a shipped one. */
function checkSounds(
  { kinds, sounds }: ActorFamily,
  cues: Set<string>,
  instruments: Set<string>,
): void {
  const shipped = new Set<string>(Object.values(SoundCueId));

  for (const [name, { score, like }] of Object.entries(sounds?.cues ?? {})) {
    if (shipped.has(name) || cues.has(name)) {
      throw new RangeError(
        `The family of ${kindsOf(kinds)} brings the cue '${name}', which is already ${shipped.has(name) ? 'a shipped cue' : "another family's"}`,
      );
    }

    if (score.name !== name) {
      throw new RangeError(
        `The cue '${name}' of the family of ${kindsOf(kinds)} holds the score of '${score.name}'`,
      );
    }

    if (!(like in CUE_PRIORITIES)) {
      throw new RangeError(
        `The cue '${name}' is placed like '${like}', which is not a shipped cue`,
      );
    }

    cues.add(name);
  }

  for (const name of Object.keys(sounds?.instruments ?? {})) {
    if (name in score.instruments || instruments.has(name)) {
      throw new RangeError(
        `The family of ${kindsOf(kinds)} brings the instrument '${name}', which is already taken`,
      );
    }

    instruments.add(name);
  }
}

/** The kinds of a family, for a message that names it. */
function kindsOf(kinds: Readonly<Record<EntityKind, ActorKind>>): string {
  return Object.keys(kinds).join(', ');
}

/** A name a family declares is not a shipped one and not another family's. */
function checkDeclaredNames(
  { kinds, names = {} }: ActorFamily,
  declared: Map<string, string>,
): void {
  for (const group of ['impacts', 'signals', 'behaviors'] as const) {
    for (const name of names[group] ?? []) {
      const key = `${group}:${name}`;

      if (SHIPPED_NAMES[group].has(name) || declared.has(key)) {
        throw new RangeError(
          `The family of ${kindsOf(kinds)} declares the ${group.slice(0, -1)} '${name}', which is already ${SHIPPED_NAMES[group].has(name) ? 'a shipped name' : 'declared by another family'}`,
        );
      }

      declared.set(key, name);
    }
  }
}

/**
 * The pictures a family brings are exactly the ones its own sheets name: a pose whose picture is
 * missing, a picture no pose names, and a name a shipped picture already has are errors that say
 * which sheet and which file.
 */
function checkPictures(
  kinds: Readonly<Record<EntityKind, ActorKind>>,
  pictures: Readonly<Record<string, IndexedBitmap>>,
): void {
  const named = new Map<string, string>();

  for (const { poses } of Object.values(kinds)) {
    for (const { image } of Object.values<{ image: string | undefined }>(poses?.poses ?? {})) {
      if (image !== undefined) {
        named.set(image, poses?.folder ?? '');
      }
    }
  }

  for (const { size, poses } of Object.values(kinds)) {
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
