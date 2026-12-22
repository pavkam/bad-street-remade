import { SHIPPED_PICTURES } from './adapters/shipped-panoramas.mjs';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { layoutPictureOf, STREET_LAYOUTS } from './adapters/street-layouts.mjs';

const originals = readdirSync(STREET_LAYOUTS).filter((file) => file.endsWith('.json'));

// Street dimensions determine camera travel even after a repaint.
test('every street keeps its layout width and extends behind the HUD', () => {
  for (const [name, picture] of SHIPPED_PICTURES) {
    // A street that joined the ten has no layout to keep: its width is its own.
    if (!/^street-\d+/.test(name)) {
      continue;
    }

    const filename = `${layoutPictureOf(name)}.json`;

    assert.ok(originals.includes(filename), name);
    const { size, origin } = JSON.parse(readFileSync(new URL(filename, STREET_LAYOUTS)));

    assert.deepEqual([picture.width, picture.height], [size.width, origin.y + size.height], name);
  }
});
