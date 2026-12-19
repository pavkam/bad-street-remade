import { recordedName } from './recorded/names.mjs';
import { recordedPose } from './recorded/sprites.mjs';
import { gorillaState } from '../../dist/units/enemies/gorilla.js';
import { grannyState } from '../../dist/units/enemies/granny.js';
import { riderState } from '../../dist/units/enemies/biker.js';
// A unit's record and everyone in the street as plain data in the game's own terms, for the pins: every
// field the game holds, with what refers elsewhere named instead of copied (another unit by the name the
// caller gives it, see `namesOf` in street-units.mjs; a spawn by its name, a pose by its sheet and name).
import { sharedSheets, unitPoses } from '../../dist/units/families.js';
import { unitSpawns } from './shipped.mjs';
import { recordedHit } from './shipped-hits.mjs';
import { namesOf } from './street-units.mjs';

const POSE_NAMES = new Map(
  [
    ...Object.entries(unitPoses).map(([kind, sheet]) => [kind, sheet.poses]),
    ...Object.entries(sharedSheets).map(([name, sheet]) => [name, sheet.poses]),
  ].flatMap(([sheet, poses]) =>
    Object.entries(poses).map(([name, pose]) => [
      pose,
      `${recordedName(sheet)}.${recordedPose(sheet, name)}`,
    ]),
  ),
);

/** Every pose of the shipped sheets, in sheet order. */
export const SHIPPED_POSES = [...POSE_NAMES.keys()];
const SPAWN_NAMES = new Map(
  Object.entries(unitSpawns).map(([name, spawn]) => [spawn, recordedName(name)]),
);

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

/** Whether a value is a unit's record. */
export const isUnitState = (value) =>
  value !== null && typeof value === 'object' && 'seen' in value && 'actionLockTicks' in value;

/** Without a naming, a record says only whether it refers to itself. */
const unnamed = (state) => (other) => (other === state ? 'itself' : 'another unit');

/** One unit's record: its fields, a unit it refers to by `name`, its spawn and poses by name. */
export function unitRecord(state, name = unnamed(state)) {
  const { shownPose, selectedPose, seen, partner, target, ...rest } = state;

  return JSON.parse(
    JSON.stringify(
      {
        ...rest,
        role: recordedName(state.role),
        spawn: spawnName(name.originOf?.(state)),
        shownPose: poseName(shownPose),
        selectedPose: poseName(selectedPose),
        seen: { ...seen, pose: poseName(seen.pose) },
        partner: partner === undefined ? undefined : name(partner),
        target: target === undefined ? undefined : name(target),
      },
      (key, value) =>
        key !== '' && isUnitState(value)
          ? name(value)
          : isHit(value)
            ? recordedHit(value)
            : value === undefined
              ? null
              : value,
    ),
  );
}

/** What the units of the street share, in the entity and geometry recordings. */
export function poolFields({ timeoutPrescaler, unitsMovedSincePicture, playerAnchorAtSnapshot }) {
  return { timeoutPrescaler, unitsMovedSincePicture, playerAnchorAtSnapshot };
}

/** Project family-owned values into the order and names of the original recording. */
export function recordedCounters(shared) {
  return { ...shared(gorillaState), ...shared(grannyState), ...shared(riderState) };
}

/** Everyone in the street, in the order they came in, each as `unitRecord` gives it, and what they share. */
export function poolRecord(units, shared = {}) {
  const name = namesOf(units);

  return {
    ...poolFields(units),
    shared: JSON.parse(
      JSON.stringify(typeof shared === 'function' ? recordedCounters(shared) : shared),
    ),
    units: units.present().map(({ state }) => unitRecord(state, name)),
  };
}

/** A unit's record as one flat row of scalars, nested parts by dotted key: what compare-builds compares. */
export function unitRow(state, name) {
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

  add(unitRecord(state, name), '');

  return row;
}
