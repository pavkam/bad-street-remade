# Street panoramas

One manifest `<name>.json` and one PNG (`<name>.png`) for each street's scenery. A street and the one five places later share one panorama. The manifest's entries are the street's restart points under the street's own names (`opening`, `second-encounter`, `final-encounter`). A restart point where part of the street looks different has a whole picture of its own, the street with that part changed, named `<panorama>-<entry>.png`; the street's checkpoint names it (`panorama: 'grey-stoops-second-encounter'`). The rest show the street's picture.

- `grey-stoops`: streets 1 and 6. The `second-encounter` has its own picture.
- `brick-rowhouses`: streets 2 and 7. No other picture.
- `park-fence`: streets 3 and 8, the green street. No other picture.
- `brick-shopfronts`: streets 4 and 9. No other picture.
- `poster-walls`: streets 5 and 10. The `final-encounter` has its own picture.

These pictures may be repainted. The checks against the DOS recordings draw the streets from the original set in `tests/assets/original-panoramas/`, so a repainted picture does not fail them; a repainted picture must keep its manifest's size and restart points (`tests/original-panoramas.test.mjs`).
