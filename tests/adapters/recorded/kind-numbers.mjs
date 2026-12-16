// The numbers the recordings hold for entity kinds and spawn presets. The game names both; the
// original numbered the kinds 0 to 19 in the order of its cast table and the presets 0 to 21. The
// order below is that numbering, so a recorded role byte or preset number is a place in these lists.
import { EntityKind } from '../../../dist/game/entities/kinds.js';
import { selectorOfCue } from './cue-numbers.mjs';
import { hitNumber } from './hit-numbers.mjs';
import { SpawnPreset } from '../../../dist/game/entities/spawn-presets.js';

export const RECORDED_KINDS = [
  EntityKind.Player,
  EntityKind.Mafioso,
  EntityKind.BasketBaller,
  EntityKind.MafiosoBlade,
  EntityKind.Granny,
  EntityKind.Gorilla,
  EntityKind.Bulldog,
  EntityKind.KarateGuy,
  EntityKind.GorillaAttack,
  EntityKind.GrannyPurse,
  EntityKind.KarateHands,
  EntityKind.Basketball,
  EntityKind.Fatty,
  EntityKind.SpeechBubble,
  EntityKind.Motorcyclist,
  EntityKind.InvisibleScalper,
  EntityKind.FlyingHeart,
  EntityKind.InvisibleProjectile,
  EntityKind.Scalper,
  EntityKind.Bomb,
];

export const RECORDED_PRESETS = [
  SpawnPreset.Player,
  SpawnPreset.MafiosoFromRight,
  SpawnPreset.BasketBaller,
  SpawnPreset.MafiosoBlade,
  SpawnPreset.GorillaAttack,
  SpawnPreset.GrannyFromRight,
  SpawnPreset.Gorilla,
  SpawnPreset.Bulldog,
  SpawnPreset.KarateGuy,
  SpawnPreset.GrannyPurse,
  SpawnPreset.KarateHands,
  SpawnPreset.Basketball,
  SpawnPreset.MafiosoFromLeft,
  SpawnPreset.GrannyFromLeft,
  SpawnPreset.Fatty,
  SpawnPreset.SpeechBubble,
  SpawnPreset.Motorcyclist,
  SpawnPreset.InvisibleScalper,
  SpawnPreset.FlyingHeart,
  SpawnPreset.InvisibleProjectile,
  SpawnPreset.Scalper,
  SpawnPreset.Bomb,
];

/** The kind table as it was recorded: member names to numbers (a kind added since is not in it). */
export function recordedKindEnum() {
  return Object.fromEntries(
    Object.entries(EntityKind)
      .filter(([, kind]) => RECORDED_KINDS.includes(kind))
      .map(([name, kind]) => [name, kindNumber(kind)]),
  );
}

/** The preset enum as it was recorded, likewise. */
export function recordedPresetEnum() {
  const names = Object.keys(SpawnPreset);
  const nameOf = (preset) => names.find((name) => SpawnPreset[name] === preset);

  return Object.fromEntries([
    ...RECORDED_PRESETS.map((preset, number) => [number, nameOf(preset)]),
    ...RECORDED_PRESETS.map((preset, number) => [nameOf(preset), number]),
  ]);
}

/** The role byte a recording holds for a slot: 255 for a free one. */
export function roleByte(role) {
  return role === undefined ? 255 : kindNumber(role);
}

/** The number a recording holds for a kind. */
export function kindNumber(kind) {
  const number = RECORDED_KINDS.indexOf(kind);

  if (number < 0) {
    throw new RangeError(`The recordings have no kind ${kind}`);
  }

  return number;
}

/** The kind a recorded number stands for. */
export function kindOfNumber(number) {
  const kind = RECORDED_KINDS[number];

  if (kind === undefined) {
    throw new RangeError(`The recordings have no kind numbered ${String(number)}`);
  }

  return kind;
}

/** The number a recording holds for a spawn preset. */
export function presetNumber(preset) {
  const number = RECORDED_PRESETS.indexOf(preset);

  if (number < 0) {
    throw new RangeError(`The recordings have no preset ${preset}`);
  }

  return number;
}

/** The preset a recorded number stands for. */
export function presetOfNumber(number) {
  const preset = RECORDED_PRESETS[number];

  if (preset === undefined) {
    throw new RangeError(`The recordings have no preset numbered ${String(number)}`);
  }

  return preset;
}

/** The value with every `preset`, hit `definition` and sound cue it holds as the number the recordings gave it. */
export function recordedNames(value) {
  if (Array.isArray(value)) {
    return value.map(recordedNames);
  }

  if (
    value === null ||
    typeof value !== 'object' ||
    Object.getPrototypeOf(value) !== Object.prototype
  ) {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value).map(([key, inner]) => [
      key,
      key === 'preset' && typeof inner === 'string'
        ? presetNumber(inner)
        : key === 'definition' && typeof inner === 'string'
          ? hitNumber(inner)
          : key.endsWith('Cue') && typeof inner === 'string'
            ? selectorOfCue(inner)
            : recordedNames(inner),
    ]),
  );
}
