# Street panoramas

One manifest `<name>.json` and one PNG per graphics profile (`<name>-cga.png`, `<name>-ega.png`) for each street's scenery. A street and the one five places later share one panorama. A checkpoint that redraws part of it has a patch, named `<panorama>-first-checkpoint-<profile>.png` or `<panorama>-second-checkpoint-<profile>.png` after the checkpoint it belongs to; the rest have none.

- `grey-stoops`: streets 1 and 6. First checkpoint redraws a 32 × 24 patch.
- `brick-rowhouses`: streets 2 and 7. No patch.
- `park-fence`: streets 3 and 8, the green street. No patch.
- `brick-shopfronts`: streets 4 and 9. No patch.
- `poster-walls`: streets 5 and 10. Second checkpoint redraws a 728 × 112 patch.
