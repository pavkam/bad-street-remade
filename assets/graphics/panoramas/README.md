# Street panoramas

One manifest `<name>.json` and one PNG (`<name>.png`) for each street's scenery. A street and the one five places later share one panorama. The manifest's entries are the street's restart points under the street's own names (`opening`, `second-encounter`, `final-encounter`). A restart point that redraws part of the picture has a patch, named `<panorama>-<entry>.png` after its entry; the rest have none.

- `grey-stoops`: streets 1 and 6. The `second-encounter` has a patch.
- `brick-rowhouses`: streets 2 and 7. No patch.
- `park-fence`: streets 3 and 8, the green street. No patch.
- `brick-shopfronts`: streets 4 and 9. No patch.
- `poster-walls`: streets 5 and 10. The `final-encounter` has a patch.

These pictures may be repainted. The checks against the DOS recordings draw the streets from the original set in `tests/assets/original-panoramas/`, so a repainted picture does not fail them; a repainted picture must keep its manifest's size, restart points and patch rectangles (`tests/original-panoramas.test.mjs`).
