# Original EGA mode

Choose **EGA · 16 colors** in the Graphics selector before Play or Restart. CGA remains available. The original monochrome splash still appears first; the game then selects EGA mode 0Dh for its title, menus and gameplay.

This is the executable's separate EGA rendering path, not a recolored CGA frame. Original tile expansion, sprite colors, edge masks, cached background copies, scrolling and shake offsets run as ordinary TypeScript in [ega-renderer.ts](../src/game/rendering/raster/ega.ts). [BrowserGame](../src/game.ts) presents the resulting color-index image at 320×200.

| Original entry | Current operation                                                 |
| -------------- | ----------------------------------------------------------------- |
| `0000:A162`    | Initialize the 40-byte row directory and original palette         |
| `0000:A201`    | Expand tiles and restore/save cached backgrounds                  |
| `0000:A486`    | Copy dirty work rows to visible output, including vertical shakes |
| `0000:9583`    | Draw sprite spans using original EGA colors and masks             |
| `0000:816A`    | Scroll row addresses and compact the original 39-byte cached row  |

Production stores EGA pixels as palette indices. It has no graphics-controller register model or simulated hardware latches. An original planar byte corresponds to eight indexed pixels; the drawing functions express the same writes directly.

The game supplies a custom 16-entry EGA palette. Mode 0Dh uses the 200-line RGBI display interface: palette bit 4 supplies intensity, and the ordinary RGBI brown adjustment remains visible. It does not use the 64-color interpretation intended for the high-resolution Enhanced Color Display modes. The [IBM EGA Technical Reference](https://www.minuszerodegrees.net/oa/OA%20-%20IBM%20Enhanced%20Graphics%20Adapter.pdf), printed pages 5–6 and 56–57, describes the mode/display and palette outputs. The palette values themselves come from the unchanged executable.

## Verification

`npm run verify` checks both profiles. The same startup, ten-variant gameplay and lifecycle scenarios compare game fields and the complete visible image against the original instruction reference. Each profile covers 600 gameplay frames and 440 two-player death/stage-transition frames, plus high-score editing, final-life game over and demo exits.

EGA-specific routine tests cover 96 tile/cache/copy cases, 384 span cases, initialization/palette calls and scroll compaction. The reference side uses a separate [test-only planar EGA bus](../tests/ega-reference.mjs), implementing documented write modes, latches and plane masks so the original instructions run unchanged. Production never imports it.

The tested EGA reference advertises the original 256 KiB adapter configuration. Other memory sizes, Tandy output, scanout contention, monitor electronics and electrical color calibration are outside this profile.
