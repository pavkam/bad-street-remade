# Route search on the original

These tools drive the DOS original (through the tag's scene reference, `sim.mjs`) one stage frame at a time with full-state
snapshot and restore, and look for key sequences that win a street from controller inputs alone. They never run the
candidate. They need `TAG_ROOT`, a built `dos-verification-v1` checkout. Run them niced (`nice -n 10`), at most four at
once, and point `TMPDIR` and the `OUT`, `PROGRESS_OUT` and `FAIL_OUT` files at a disk with space. A tape found here is
recorded with `tools/reference/observations/capture.mjs` (see its README).

- `beam.mjs`: whole-street beam search. Each step holds one of 18 key combinations for K frames; fitness is lives, stamina,
  world column, score and opponent health.
- `beam-segment.mjs`: the same search with lazy snapshots, `PREFIX` segments and shaping (below). Use this one.
- `death.mjs`: finds input-only routes that lose a life.

## What made Levels 8 and 9 work

1. **Search in segments from the opening.** The original's random results follow a chain that depends only on how many
   requests came before, so a segment searched from a prefix of the same run keeps the random stream continuous; a search
   started from a checkpoint cannot be stitched to the opening. Search the whole street first, take its best path up to
   the point where it died (`PROGRESS_OUT`/`FAIL_OUT`), and re-search from shortly before it with `PREFIX` and
   `PREFIX_FRAMES`. Several short, narrow beams (width 12 to 24, hold 1 to 2) beat one wide one.
2. **Stamina is the wall; hearts restore it.** A heart sets stamina back to the maximum, and the only source is a scalper.
   The scalper decides with a random draw: 150 or more offers a heart, otherwise a bomb, and a bomb excludes the heart.
   Random rollouts almost never got a heart. Reward the heart instead: `HEARTPRES` (a heart is on screen), `BOMBPEN`,
   `SCALPW`, and `DRAWW`/`DRAWMAX` (reward extra random requests before the encounter, which shifts the draw to a high
   value). Once the heart is on screen set `HEARTPRES=0` and `HEARTW=3`, or the beam hoards it. Reach the scalper
   hurt: a heart collected at full stamina is wasted.
3. **Isolate one fight.** `COLCAP=n` stops the beam rushing past a fight to a later column without the checkpoint (such
   a state is invalid). `STOPCP=n` ends a search at the first node holding checkpoint n, so a single fight is searched
   alone from a saved prefix. Weights that worked: `HPW=60..150` for stamina, `ENW=40..150` for opponent health, `CPW` for
   checkpoints, `DIV=1` (half the beam by fitness, half by least opponent health), `FULL=1` (all 18 combinations).
4. **Read the dumps before widening.** Event dumps (health and spawns per frame) showed where stamina went (Level 9: four
   gorilla attacks, the fatties cost none) and that a wider beam was not the lever.
5. **The stage clock is not a wall: a death resets it.** The clock (Level 9: 150 s, about 2,616 frames) drains stamina to
   zero when it runs out, but losing a life restarts the stage at its last checkpoint with full stamina and a fresh clock
   (`resetStageState`). `ALLOWLOSS=1` lets a prefix contain that death; idle after the checkpoint until the stamina bar
   empties, then search the final stretch from the respawn. A clear found this way loses a life and must be labelled
   so (`livesLost` on its `openingClears` entry; the matrix says "not a no-death clear").

Recipes: Level 8 (`clear-8`) is three segments (whole street; from frame 440 with `COLCAP=141 HEARTPRES=3000 BOMBPEN=300`;
from the karate trio). Level 9 (`clear-9`) takes the first scalper's heart with `DRAWW=800 DRAWMAX=4 HEARTPRES=4000
BOMBPEN=600`, finishes the column-195 fatty and gorilla fights for checkpoint 2, dies once on purpose, then searches the
final stretch from the respawn with `HPW=40..150 ENW=40..150`.
