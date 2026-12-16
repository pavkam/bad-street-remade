// Prints what a pin's capture finds in the game today, to compare with the fixture by eye or diff.
// Usage: node tests/pins/print.mjs <pin>  (props-play also takes the commit the output is labelled with)
// The fixtures were recorded from earlier code, as the table says; do not re-record one to make a
// test pass. A pin is the folder tests/pins/<pin>/ with a <pin>-capture.mjs module.
const pins = {
  'actor-lifecycle': ['captureActorLifecycle', 'before the single actor class (de5dd57)'],
  'actor-play': [
    'captureActorPlay',
    'the build before the actor classes were split (modernization a23a9cd)',
  ],
  'asset-allocation': [
    'captureAssetAllocation',
    'before the allocation rules were restated by name',
  ],
  'hud-panel': ['captureHudPanel', 'fa1549de, with the tile-plane pins of the HUD still in place'],
  'entity-residue': ['captureEntityResidue', 'before the entity byte idioms were retyped'],
  geometry: ['captureGeometry', 'before geometry was restated in game units'],
  'props-play': ['captureProps', 'the thrown objects before they were one class each (948b6ea)'],
  'ui-residue': ['captureUiResidue', 'the unmodified code before the operands were named'],
};
const [name, label] = process.argv.slice(2);
const pin = pins[name ?? ''];

if (pin === undefined) {
  console.error(`Usage: node tests/pins/print.mjs <${Object.keys(pins).join('|')}>`);
  process.exit(2);
}

const [capture, recordedFrom] = pin;
const module = await import(`./${name}/${name}-capture.mjs`);
const result = await module[capture]();

console.error(`The fixture was recorded from ${recordedFrom}.`);
console.log(
  JSON.stringify(
    name === 'props-play' ? { recordedOn: label, scenarios: result } : result,
    null,
    name === 'props-play' ? 1 : 2,
  ),
);
