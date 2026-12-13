# BADSTR 211 acceptance

| Revision | Command or witness | Result |
| --- | --- | --- |
| 30da342 (dos-verification-v1) | Original shipped page, Playwright Chromium, menu-selected levels 2 and 3 in CGA and EGA | 28 frozen 320 × 200 RGBA frames. See `chromium.log` and `browser-capture.json`. |
| 13be1d3 | Fresh `npm run verify:reference` with isolated candidate and tag copies | Exit 0. 633 archived tests, 46 gameplay contracts, 52 original camera routes, 40,077 native effects and 103,953 original-instruction comparisons. See `reference-final.log`. |
| 13be1d3 | Independently rebuilt camera fixture and candidate comparison | 26 starts, five layouts and two profiles. 8,204 frames, 8,256 presentations. All 53 candidate tests passed. See `source-verify.log` and `camera-final.log`. |
| eec5966 (integrated calibration and title lint cleanup) | `npm run verify` and `npm run test:e2e:browser` | Both exited 0. 495 native tests, 10 Chromium routes. See `verify-integrated.log` and `browser-integrated.log`. |
| 935681d (following camera migration) | Rebuilt candidate, same committed camera and selected-level fixtures | 53 camera checks and 10 shipped Chromium cases passed. See `migrated-camera.log` and `migrated-browser.log`. |

The original calibration uses ordinary entry initialization followed by controlled camera speed, gate and impact inputs. The final checkpoints of stages 5 and 10 end at column 223. The keyboard-only Chromium routes record the one-player stage selection, start card, street entry, walking, attack and key release.

Three independent candidate mutations each exited 1. A saved entry shifted from column 40 to 41 failed at level 1/checkpoint 1/CGA startup (`origin.mutation.log`). An overlay ink change failed at level 1/checkpoint 0/CGA, frames 1–8, column 8 (`overlay.mutation.log`). A one-tick stop delay with frame and column held fixed failed at frame 133, column 116, expected relative tick 132 (`stop.mutation.log`).

Browser checkpoint 6e0c1f8 integrated as 4595821. Calibration checkpoint 13be1d3 integrated as 72cf1ed. The fixture and its reseeding instructions are in `tests/replays/camera.md` and `tests/browser-e2e/README.md`.
