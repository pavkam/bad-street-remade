// What the game is assembled from, as the recordings number it: the kinds, presets and hits, and the
// interaction table; and a digest of the artwork variants, the spawn presets and the roles (the
// recorded entity records). Serves game-numbering.json. The poses are in pose-tables.json.
import { createHash } from 'node:crypto';
import { FAMILIES } from '../../../dist/game/actors/families.js';
import { rolesOf } from '../../../dist/game/actors/family-tables.js';
import { InteractionId } from '../../../dist/game/actors/interactions.js';
import { actorSpawns } from '../../adapters/shipped.mjs';
import { impactNumber } from '../../adapters/recorded/event-numbers.mjs';
import { RECORDED_INTERACTIONS } from '../../adapters/recorded/hit-numbers.mjs';
import {
  presetNumber,
  RECORDED_KINDS,
  RECORDED_PRESETS,
  recordedKindEnum,
  recordedPresetEnum,
} from '../../adapters/recorded/kind-numbers.mjs';
import { legacyHitIds } from '../../adapters/recorded/legacy-names.mjs';
import { recordedSpawn } from '../../adapters/recorded/recorded-spawns.mjs';
import { recordedRoles, recordedVariantTable } from '../../adapters/recorded/recorded-variants.mjs';

/** The game holds a reach as signed world units; the original held a byte of pixels. */
const recordedByte = (units) => (units / 2) & 255;

export function captureGameNumbering() {
  const spawns = Object.fromEntries(
    RECORDED_PRESETS.map((preset) => [presetNumber(preset), recordedSpawn(actorSpawns[preset])]),
  );
  const roles = recordedRoles(RECORDED_KINDS.map((kind) => rolesOf(FAMILIES)[kind]));
  const entities = JSON.stringify({ variants: recordedVariantTable(), spawns, roles });

  return {
    kinds: recordedKindEnum(),
    presets: recordedPresetEnum(),
    hits: legacyHitIds(InteractionId),
    // A hit once had one height; its bottom (equal to it for every shipped hit) was added after.
    interactions: RECORDED_INTERACTIONS.map(({ height, near, far, action, damage }) => ({
      height: recordedByte(height),
      near: recordedByte(near),
      far: recordedByte(far),
      action: impactNumber(action),
      damage,
    })),
    variantsSpawnsRoles: createHash('sha256').update(entities).digest('hex'),
  };
}
