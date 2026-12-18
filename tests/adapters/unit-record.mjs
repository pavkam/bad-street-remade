// A unit's slot and the slot pool as plain data in the game's own terms, for the pins: every field the
// game holds, with what refers elsewhere named instead of copied (another unit by its slot, a spawn by
// its name, a pose by its sheet and name).
import { sharedSheets, unitPoses } from '../../dist/units/families.js';
import { unitSpawns } from './shipped.mjs';
import { recordedHit } from './shipped-hits.mjs';

const POSE_NAMES = new Map(
  [
    ...Object.entries(unitPoses).map(([kind, sheet]) => [kind, sheet.poses]),
    ...Object.entries(sharedSheets).map(([name, sheet]) => [name, sheet.poses]),
  ].flatMap(([sheet, poses]) =>
    Object.entries(poses).map(([name, pose]) => [pose, `${sheet}.${name}`]),
  ),
);

/** Every pose of the shipped sheets, in sheet order. */
export const SHIPPED_POSES = [...POSE_NAMES.keys()];
const SPAWN_NAMES = new Map(Object.entries(unitSpawns).map(([name, spawn]) => [spawn, name]));

/** A pose by its sheet and name; one the shipped sheets do not hold, by its picture. */
export function poseName(pose) {
  return pose === undefined
    ? undefined
    : (POSE_NAMES.get(pose) ?? `picture ${pose.image ?? 'blank'}`);
}

/** A spawn by its name; one the shipped families do not hold, as its values. */
export function spawnName(spawn) {
  return spawn === undefined ? undefined : (SPAWN_NAMES.get(spawn) ?? spawn);
}

/** The hit that struck a unit: the pins hold it as a table entry. */
const isHit = (value) =>
  value !== null && typeof value === 'object' && 'impact' in value && 'contactAhead' in value;

const isSlot = (value) =>
  value !== null && typeof value === 'object' && 'seen' in value && 'index' in value;

/** One unit's slot: its fields, a unit it refers to by slot, its spawn and poses by name. */
export function unitRecord(slot) {
  const { spawn, shownPose, selectedPose, seen, partner, target, ...rest } = slot;

  return JSON.parse(
    JSON.stringify(
      {
        ...rest,
        spawn: spawnName(spawn),
        shownPose: poseName(shownPose),
        selectedPose: poseName(selectedPose),
        seen: { ...seen, pose: poseName(seen.pose) },
        partner: partner?.index,
        target: target?.index,
      },
      (key, value) =>
        key !== '' && isSlot(value)
          ? `slot ${value.index}`
          : isHit(value)
            ? recordedHit(value)
            : value === undefined
              ? null
              : value,
    ),
  );
}

/**
 * The pool fields in the entity and geometry recordings. The HUD recordings track the opponent
 * by slot number and its search delay separately, even now that both live on Slots.
 */
export function poolFields({ timeoutPrescaler, unitsMovedSincePicture, playerAnchorAtSnapshot }) {
  return { timeoutPrescaler, unitsMovedSincePicture, playerAnchorAtSnapshot };
}

/** The slot pool and what all units share, every slot as `unitRecord` gives it. */
export function poolRecord(slots, shared = {}) {
  return {
    ...poolFields(slots),
    shared: JSON.parse(JSON.stringify(shared)),
    items: slots.items.map(unitRecord),
  };
}

/** A unit's record as one flat row of scalars, nested parts by dotted key: what compare-builds compares. */
export function unitRow(slot) {
  const row = {};
  const add = (value, path) => {
    if (value !== null && typeof value === 'object') {
      for (const [key, inner] of Object.entries(value)) {
        add(inner, path ? `${path}.${key}` : key);
      }
    } else {
      row[path] = value;
    }
  };

  add(unitRecord(slot), '');

  return row;
}
