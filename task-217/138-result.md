# Stage 1 Chromium panorama acceptance

The browser checkpoint is `b46487d113cf64a28acaed63ff88ab2719d98742`. Its two additions are `tests/browser-e2e/panorama.spec.mjs` and `tests/browser-e2e/panorama.json`.

The pristine browser checkout was `dos-verification-v1` at `30da342def0e045a49adff4ea7f76b03e1b8fe8d`. The live HTTP response for its shipped bundle matched its local build, SHA-256 `e357f6941f98aa6eabc9aae822e6d3fd5e80cee5fdff57ad46ab1691b794d0f3`. The fixed Playwright viewport was 1280×960 at device scale 1. The original 960×720 composited Canvas captures are saved as `screen-{cga,ega}-{0,36,44,60,80,96}.png`. Each screenshot's 320×200 sampled RGBA values also matched the Canvas backing pixels captured independently at the same tick.

The one-player route presses Digit4 on menu tick 117, waits 108 ticks, holds Right on the Stage 1 street and holds Enter between Right ticks 16 and 24. Each 22×35 skyline patch at y=38 had exactly one match per recorded viewport, in both modes.

| Ticks holding Right | Skyline x | Leftward displacement in game pixels |
| ---: | ---: | ---: |
| 0 | 212 | 0 |
| 36 | 204 | 8 |
| 44 | 180 | 32 |
| 60 | 132 | 80 |
| 80 | 84 | 128 |
| 96 | 36 | 176 |

The final disposable candidate was a fresh archive of integrated main `a68318c4fb7f3bbe2155f996b08c98d733b8150f`, including the typed Stage 1 encounter. Its results also matched the previous merged-tree rehearsal (`f059de5a`). Both profile runs passed after a clean install/build. A source PNG edit changed one EGA RGB pixel in `street-01-ega.png` at (336,16), grey #aaaaaa to yellow #ffff55. After rebuild CGA passed. EGA first failed at Right tick 44, when this pixel entered the sampled viewport at screen (304,48). The screenshot pixel digest changed from `4dc68a3fb43da1e1eba72e330d1e6e659df0400c7dd2e9b18cec348b17f5159a` to `6e1f98f2cd7a6a6662ca03d39f4b5293686598fda6b38ff3df68fd7a26664fda`, exactly matching a one-pixel prediction from the frozen screenshot. See `clean-proof.log`, `mutant.log`, `predicted.log` and `proof.log`.

The shipped fresh menu offers stages 1–3 and has no saved-session import. Stage 6 retains its independently calibrated saved controller routes in `tests/replays/camera.md`.
