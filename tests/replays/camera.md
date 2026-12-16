# Street viewport calibration

[Camera observations](camera-observations.json) record 26 reachable level/checkpoint starts in both original modes (CGA and EGA); the game is replayed against the EGA routes. The source is `dos-verification-v1` at `30da342def0e045a49adff4ea7f76b03e1b8fe8d`. Across 52 runs the original completed 8,204 camera frames and made 8,256 presentations, including 52 extra displaced views during impact. [The candidate test](../camera-replays.test.mjs) compares the shipped Canvas presenter and controller with those recordings.

## Origins and ends

Columns count eight displayed pixels. Positions in each list are ordered by checkpoint, starting at zero. The playfield occupies x=0–319 and y=32–199. In a fully filled view, the left edge on the street is `8 × column − 320` pixels. The first 40 presentations build the new street over the previous screen. They retain visible actors, HUD and setup text.

| Level variants | Layout | Origin columns | First full view | First held column |
| -------------- | ------ | -------------- | --------------- | ----------------- |
| 1, 6           | 0      | 0, 40          | 40, 80          | 116, 116          |
| 2, 7           | 1      | 0, 62          | 40, 102         | 148, 148          |
| 3, 8           | 2      | 0, 40, 100     | 40, 80, 140     | 174, 174, 174     |
| 4, 9           | 3      | 0, 61, 154     | 40, 101, 194    | 236, 236, 236     |
| 5, 10          | 4      | 0, 54, 132     | 40, 94, 172     | 233, 233, 223     |

At frame 40, `playfield[0]` is the SHA-256 of the first complete visible playfield. At frame 56, `playfield` contains the displaced hit-shake view followed by the restored view, in order. Each digest covers exactly 320 × 168 row-major RGBA pixels, without bank padding. The `viewport` digest also checks the HUD and the full sequence of presentations between successive breakpoints. For each presentation it includes the relative tick followed by 320 × 200 RGBA pixels. The `motion` digest covers each frame’s relative tick, world column, camera phase, gate and applied step. Tick zero is the first completed prefill presentation in that run. `firstHold` records the first frame and tick on which the scenery stream holds the gate, followed by two further frames at the end.

## Route and input

Each original run starts from the menu. Levels 1–3 at checkpoint zero use the actual menu stage selector. The remaining entries use the tagged recorder’s first-stage setup fields. The original game loads the configuration, initializes its actors and scenery and performs the ordinary 40-frame prefill.

The [camera tape](camera-route.mjs) extends that scene with controlled scroll and impact inputs. Frames 41–48 use a one-unit camera step. Frames 49–52 use two units. Frames 53–55 hold the encounter gate. Frame 56 releases it and seeds the renderer’s hit response. The original chooses four values with exclusive bound 100, issues the displaced presentation and restores the scene. The candidate consumes the same four recorded draws at the same boundary. From frame 60 the original advances a column at a time until the scenery stream finds its own end. Stages 5 and 10 reach the shorter end at column 223 from the last checkpoint. These steps isolate the street renderer from real-time combat and encounter progression. The [real Chromium routes](../browser-e2e/README.md) use keyboard inputs and the shared 18 Hz controller clock.

The separate `scrollRequests` table exercises the original speed selector at 1F83h. With the previous request preserved, the player’s x crossing 190/205 increases the request, and crossing below 203/188 reduces it. The high byte of x also selects the fast request. The recording distinguishes the requested speed of 0, 1 or 2 from the step the routine actually applies at that update. The candidate calls its own player-position selector on the same sequence.

## Reproduce

Build the [archived instruction runner](../../tools/artwork/README.md) in a disposable checkout of the tag. The original CI job also reproduces the camera records during `npm run verify:reference`. To check only this calibration, run the following commands from this checkout.

```sh
node tests/replays/original-camera.mjs --archive ../bad-street-remade-evidence
npm run build
node --test tests/camera-replays.test.mjs
```

[The original capture](original-camera.mjs) verifies the seven original files and the pinned instruction-runner build. It uses the real game’s 1DA6h stream loop and samples completed views at 1DB1h. It extends the private prefill loop limit after the fortieth frame and samples the intermediate hit copy at 830Fh. It reads live BIOS palettes and the original CGA banks or EGA planes. The candidate uses its own scene interpreter, paced frame routine, clock and browser presenter. The optional `--record PATH` writes a fresh fixture for review.
