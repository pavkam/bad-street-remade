# Street panoramas

One PNG, `<name>.png`, for each street's scenery: 168 rows high, 8 pixels to a world column, its width the street's length. Each street has its own picture: streets 1 to 5 by day, streets 6 to 10 at dusk (`dusk-<name>.png`). A picture is an 8-bit PNG with up to 256 colours of its own. Both sets were repainted (2026-12-17) from the original pictures by a script that is not in the repository, at the original size: one picture pixel to one screen pixel, as the actors are drawn. Where the restart points lie is the street's own code (in percent of its length, `src/streets/street-*.ts`). A restart point where part of the street looks different has a whole picture of its own, the street with that part changed, named `<panorama>-<entry>.png`; the street's checkpoint names it (`panorama: 'grey-stoops-second-encounter'`). The rest show the street's picture.

- `grey-stoops`: street 1; `dusk-grey-stoops`: street 6. Each has a `second-encounter` picture.
- `brick-rowhouses`: street 2; `dusk-brick-rowhouses`: street 7.
- `park-fence`: street 3; `dusk-park-fence`: street 8, the green street.
- `brick-shopfronts`: street 4; `dusk-brick-shopfronts`: street 9.
- `poster-walls`: street 5; `dusk-poster-walls`: street 10. Each has a `final-encounter` picture.

These pictures may be repainted. The checks against the DOS recordings draw the streets from the original set in `tests/assets/original-panoramas/`, so a repainted picture does not fail them; a repainted picture must keep its original's size (`tests/original-panoramas.test.mjs`).
