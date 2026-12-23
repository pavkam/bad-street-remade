# Architecture: a tour of `src/`

This is a guided walk for a new contributor. It follows one frame of play from the clock to the pixels, then says where each kind of content lives. The vocabulary is:

- A **street** is an authored place, one `Street` (`src/streets/engine/index.ts`): its parameters, panorama and encounter script.
- A **stage** is a street being played: the session's active run through it.
- A **session** is one playthrough, from its start until it is over or left: a game or the demo ([`src/game/session.ts`](../src/game/session.ts)). The **game** is the machine that plays sessions one after another, with the menu between them; it tells the session what happened (points, a lost life, a street won) and shows what the session holds. A session never reaches for the game.
- An **encounter** is the script of a street: the generator that spawns enemies, waits for the player and opens checkpoints.

The [`street()` factory](../src/streets/engine/index.ts) builds a reusable definition and [`encounter()`](../src/playfield/encounter.ts) runs its checkpoint scripts with fresh state. The player's record holds a zero-based `streetIndex`. The menu numbers streets from one. Custom lists advance in order and loop unless the game supplies `nextStreetIndex`. The shipped route visits streets 7, 9, 8 and 10 before looping to 6. `UnitSize` determines which enemies can appear together.

## The shape of the program

```text
index.html
  └── browserGame() (src/browser-game.ts)     DOM events, Web Audio, the clock
        ├── browserRenderer()  (src/rendering/browser-renderer.ts)   the picture on the Canvas and its size
        └── game()  (src/game/game.ts)         its parts, the session loop and key polling

src/
  ├── browser-game.ts  the browser host and clock
  ├── timing.ts   millisecond durations and fixed simulation steps
  ├── compiled-artwork.d.ts, compiled-font.d.ts and compiled-sounds.d.ts  types for generated assets
  ├── geometry.ts world coordinates, shared dimensions and display proportions
  ├── parameters.ts  the numbers a designer tunes
  ├── utils.ts    small generic helpers
  ├── game/       game and stage loops, sessions, time and keyboard input
  │               (index.ts defines the clock, options and shared keys)
  ├── testing/    the host a test gives a game: a scripted clock, a recording speaker and renderer
  ├── lobby/      the opening, title and pause menus, demo, high scores
  ├── streets/    one definition per street and the list of shipped streets
  │   └── engine/ street definitions and the script commands available to authors
  ├── playfield/  street scripts, arrivals, combat, movement, camera, scenery and sprites
  ├── units/      player.ts and one file per enemy, projectile and prop
  │               shared actions, movement, poses and reactions
  ├── hud/        the status panel: its layout, values and drawing
  ├── rendering/  images, drawing surfaces and the browser renderer
  ├── sounds/     the music and the effects, one file each
  └── audio/      the sound system: plays sounds on an output, knows nothing of the game
```

The [`browserGame()`](../src/browser-game.ts) factory binds the page controls and uses [`browserRenderer()`](../src/rendering/browser-renderer.ts) to draw on the canvas. A custom page can supply just a list of streets. Each street brings the units it uses. The optional `onStart` callback receives each new game before the opening picture. Everything under `src/` runs the same in a browser and in the Node tests, because it talks to the page through small interfaces (a clock, a renderer and a speaker).

[`game(options)`](../src/game/game.ts) builds one independent game. The [`Game` and `Keyboard` interfaces](../src/game/index.ts) describe the objects the factories return. Their methods keep their state when passed to a callback. For example, a test can run two sessions side by side without sharing input or a clock.

```ts
import { game } from '../src/game/game.js';
import { testHost } from '../src/testing/test-host.js';

const first = game(testHost());
const second = game(testHost());
const { newGame, startSession } = first;

startSession(newGame(3));
first.keyboard.press('KeyX', 'x');
second.pollKey(); // undefined
first.pollKey(); // 'X'
```

A component test can call `game()` with only the options it uses. The browser starts a game with `game({ artwork, font, clock, renderer, speaker })`. The clock measures elapsed milliseconds and schedules waits against deadlines. A zero delay lets the browser deliver key releases during name entry. The page activates and closes the speaker. Each game creates its own synthesizer, which runs silently if no speaker is supplied. Units can request or stop an effect. Only the game drives playback ticks. Tests can pass `onBoundary` alongside the other options to observe the loop.

The [argument checks](../src/game/validation.ts) reject malformed objects with `TypeError` and invalid counts or street indices with `RangeError`. Clock and random source assertions run when those values are used. The clock must never go backwards, and a draw for a bound of five must return a whole number from zero through four.

The menu calls `newGame` or `newDemo`. Both use the [session factory](../src/game/session.ts) to create the player's record and a fresh clock. The demo's record has no lives and it reads its buttons from [`demoButtons`](../src/game/session.ts). The game keeps that reader across demos so an interrupted gesture resumes with its remaining polls. Each new demo gets its own countdown in milliseconds.

`startSession` makes it active and refreshes the HUD. The player owns a fresh store of unit progress. A new playfield gets that store and the longer-lived store in the game’s cast. The unit family defines the contents of both. The game selects a street and checkpoint from the active player at each level opening. The game sends display updates to the HUD, which keeps its state private. A player update changes only the supplied fields. The HUD copies the opponent’s health when it receives the unit. The game sends the new clock reading after the street scrolls in and calculates the time bonus from the session. The playfield gives each unit [its own definition and services](../src/units/index.ts). Units receive the street’s reach and momentum settings and can request player orders, strikes and points.

Each `Game` owns a separate input queue created by [`keyboard()`](../src/game/keyboard.ts). The page sends presses and releases to `game.keyboard`, as do the keyboard-driven game tests. Holding a direction affects the next order the player requests. A quick tap that ends between updates still leaves a press in the queue. At each `Game.pollKey()`, the game applies all sound and music switches in order and returns the last key. The canvas accepts presses and regains focus on a game key when focus is on the page body. The window captures releases even if the target changes. Losing focus, switching tabs, using a browser shortcut or tapping the canvas clears held buttons and preserves queued presses. Movement and attack stay active until released. Key repeats cannot restart them after focus returns.

Confirming Quit, pressing Ctrl+X and leaving the page call `Game.stop()`. It silences audio immediately. The active loop checks `isStopped()` when its current wait ends and returns to `Game.run()`, which resolves without starting another session. The game page has no start button: `index.html` calls `initialize()` and then `start()`, which opens a new game at the title each time one ends and keeps the speaker open. The first key press or pointer press opens or resumes the audio context. A page that passes a start button, such as Punch Lab, runs one game per press and releases the speaker afterwards. [God mode](../examples/punch-lab/README.md#god-mode) is kept by the page, which hands it to each game it opens. An unexpected failure still rejects the run and the page reports it without reopening.

[Menus](../src/lobby/menu.ts) read individual presses so several taps between turns stay in order. The browser maps pointer positions to percentages of the canvas. Drawing and hit testing use the same rows. The title menu starts a session. The pause menu keeps the current session, playfield and scripts in place.

When the player presses Escape, `Game.pause()` sets aside the current surface and any queued stage card. The menu gets its own surface. Frame deadlines and audio continue, while the session clock and stage loop wait. Resume restores the held picture and returns to the interrupted turn. Opening high scores from either menu only draws the table.

## How a frame is produced

```mermaid
flowchart TD
  clock["clock: fixed simulation steps (timing.ts)"] --> play
  play["stage play loop (game/stage-play.ts)"] --> follow["playfield follows the player and checks the end gate"]
  follow --> encounter["encounter script spawns and waits (playfield/encounter.ts)"]
  encounter --> deaths["player death or stage completion (game/session.ts, game/stage-play.ts)"]
  deaths --> panels["timer and stamina panels (hud/hud.ts)"]
  panels --> frame["move the camera and units (playfield/playfield.ts)"]
  frame --> compose["draw the panorama, units and HUD (game/game.ts)"]
  compose --> wait["refresh moving pictures until the turn deadline and service sound"]
  wait --> render["renderer: the picture's colors onto the Canvas (rendering/browser-renderer.ts)"]
  render --> units["next frame: advance animations, choose actions (playfield, units/action-cycle.ts)"]
  units --> clock
```

1. **The clock.** Author pose holds, enemy timeouts and screen delays in milliseconds. Use `unitsPerSecond` for movement. A pose keeps those values until the unit starts it, when the unit converts speed to the distance covered by a movement update. [Timing](../src/timing.ts) rounds simulation durations to the nearest update of the fixed step. Movement and collisions advance in this fixed order even when the display rate changes. Enemy timeouts share a street timer that pulses about once a second. [`BrowserGame`](../src/browser-game.ts) extends [`TimingProvider`](../src/game/index.ts) and reports elapsed milliseconds using `performance.now()`. The game waits for absolute deadlines so timer jitter never accumulates. Tests inject a scripted clock. After a long pause the game skips the backlog of turns. The browser timer, key polls and turns call `Game.serviceSoundTimer()`. It counts elapsed intervals from the score’s own playback rate.
2. **The stage loop.** [The game](../src/game/stage-play.ts) updates the score and calls [`playTurn`](../src/playfield/playfield.ts). The playfield checks the end gate, follows the player, advances timeouts and runs the encounter. The game then checks for an exit, death or completion. If play continues, the game updates the HUD and the playfield finishes the turn.
3. **The encounter.** Each [street](../src/streets/street-one.ts) supplies the player’s attacks and a generator for each checkpoint. The [playfield](../src/playfield/playfield.ts) drives the [encounter](../src/playfield/encounter.ts) once per turn. If an entrance must wait, the playfield retries that request before resuming the script. It tells the game when the player earns a checkpoint.
4. **The units, in the order of play.** The playfield holds its units as one list, in the order they came in ([`street-units.ts`](../src/playfield/street-units.ts)). After presentation, the playfield advances animations, publishes changed poses and prepares the next actions. Each pass visits units from newest to oldest, with the player last. On [admission](../src/playfield/street-units.ts) the playfield calls the factory in the [unit definition](../src/playfield/cast.ts). Every arrival gets an independent [unit](../src/units/unit.ts) with its own action, reactions and partner history. Units of the same kind share poses, hits and attributes. The player and enemies share [character behavior](../src/units/character.ts), including stamina and holds. Each unit measures its current standing, resolves its poses and applies its own movement rules. The player reduces jump momentum after each animation update using the current street's settings. The player never sees a button: [`player.ts`](../src/units/player.ts) turns the buttons held and the street's attacks into an order, which he asks for when he is ready for one. Units request strikes and signals from the [playfield](../src/playfield/combat.ts). It tests the last displayed poses, resolves the first eligible hit and records the opponent before the victim reacts. It delivers signals to every listener in play order. The game asks for the stamina display each active turn and passes the result to the HUD.
5. **The frame.** [Movement](../src/playfield/motion.ts) carries units with the camera, snapshots their poses, applies their steps and projects their positions. [`Game.drawFrame`](../src/game/game.ts) draws the [panorama and unit sprites](../src/playfield/drawing.ts), then the [HUD](../src/hud/hud.ts) so a high jump passes behind the stamina bar. During entry, the incoming street pushes a snapshot of the previous picture off the screen below the stationary HUD. The game draws the other units in arrival order, then draws the player on top with his origin correction.
6. **Presentation.** The game waits for the simulation deadline, advances the session clock and services sound. Stage time, the clear delay and the active demo count elapsed game milliseconds. The menu idle and name entry deadlines use the browser clock. The playfield reads each sprite once per turn. Between turn deadlines, `requestAnimationFrame` interpolates the positions of those sprites and the camera. It holds the previous pose until the turn completes and skips interpolation across wraps and changes of facing. A unit that starts to react to a blow, or to the blast of a bomb, is the exception: its struck drawing is shown from the first picture of the turn, coming from where the body was, so that it is seen as the tooth falls out. Whoever is struck in the air is put on the ground in one turn by the rules, or left up there while he skids away from a flying kick. His picture falls to the ground over up to four turns, faster and faster, unless the blow keeps a hand on him. He reels on the way, even where the rules have him lie already. A display refresh never reads input, advances a script or services audio. Timers keep running even when there are no display callbacks. Static cards appear when changed. A shake adds one immediate picture before that wait. The crash of a body against the edge shakes the turn after its last movement, once it has been seen to arrive. It lasts for the impact sound or one tick when muted. [`browserRenderer()`](../src/rendering/browser-renderer.ts) gives Canvas a live view of the picture's RGBA bytes and calls `putImageData` synchronously. Sounds go their own way: [`synthesizer`](../src/audio/synthesizer.ts) plays them a tick at a time and asks its output, on the page [`browserAudioSink`](../src/audio/browser-audio-sink.ts), for the tones of the tune, a cue or silence. The theme is performed live, an oscillator for each part, and its parts share the available volume. Every effect is a [recording](../src/audio/recording.ts) made from its score by [the baking tool](../tools/audio/bake.mjs) and carried in the page's bundle. Each strike plays the recording again on a voice of its own. The sink turns each sound down under those of a higher priority. No sound turns another away or cuts it off.

The [lobby](../src/lobby/lobby.ts) remembers the selected street between games, handles demo exits and starts the music with the title menu, which is the first screen. Its Credits choice shows the title picture with the authors of the original. Each game keeps one [high-score table](../src/lobby/high-scores.ts) that ranks scores and takes initials. The demo starts after about ten seconds on an unchanged main menu. It displays the same table without entering a score. Initials are accepted after about half a minute without a key. Both idle timers measure elapsed time, including slow updates. [`Game.showImage`](../src/game/game.ts) presents the title once and polls after each clock tick for a few seconds. These holds leave the street and session clock alone. For menus, high scores and stage cards, `showCard` queues the latest lines and a function that paints the background. On the next `waitFrame` the game paints the card, adds text and presents it once. Stage cards include the HUD. The menu and scores use the whole screen. Opening the table from the menu leaves ranking, name entry and the selected options alone. Subsequent waits keep the picture while advancing time and sound. Edits and cursor blinks request a new card. During play and the demo, the playfield asks the game to present each moving picture.

## The picture

The [art direction](art-direction.md) applies to the whole game. The [HUD](../src/hud/hud.ts) gets a running clock update before its stamina readings. It advances the idle poses and expires hit reactions on that update. It compares each reading with the last visible tooth count and checks the identity of the tracked opponent before showing a hit. Each tooth knocked out then flies on its own [fixed path](../src/hud/falling-tooth.ts), one step per running update. Paused updates and the start of a stage settle the faces. Drawing reads the saved pose without stepping it.

A unit’s pose normally takes its PNG from the actor’s folder. The frame `JumpKickLegExtended` uses `player/jump-kick-leg-extended.png`. A projectile, drop or speech bubble can name a picture in the owner’s folder directly. For instance, the basketball flies independently while its picture lives beside the Dribbler in `dribbler/thrown-basketball.png`. See the [sprite naming guide](../assets/README.md#add-a-sprite).

Each pose can [name extra drawings](authoring-enemies.md#animate-a-pose). The playfield advances their clock with the actors. [Street scenery](../src/playfield/drawing.ts) records when each unit first showed its pose and divides the hold or loop among its PNGs. Between turns it samples the earlier pose at the display time, then switches to the new pose at the deadline. Hit pauses and repeated paints freeze the drawing. Combat uses the same pose geometry throughout. A unit knocked backwards is drawn a little behind its new place and eases up to it, so the nudges of a knockback read as one slide that only slows down. Its hit boxes stay where the rules put them. One thrown against the edge of the street is drawn there without delay.

[Small talk](../src/playfield/chatter.ts) is picture only. It reads what the units are showing and writes nothing back, takes no room on the street and draws from its own random source, so a street plays the same with or without it.

The rules apply a stride on the first update. The renderer spreads its travel over the hold, carrying the old picture by the movement of the unit's origin and foot line. This keeps changes of width, height and bearing local to the picture change. A roll can flip without changing the origin. A turn that relocates the origin or a wrap skips interpolation. The [motion studio](authoring-units.md) records those same drawing calls for review.

An [`Image`](../src/rendering/index.ts) holds a width, a height and packed pixels. The `image({ width, height, pixels })` factory wraps a pixel buffer without copying it. Its `rgbaBytes()` method returns a live view of exactly those bytes. Imported PNGs also carry a `name` for artwork replacements. Sprites, panoramas and the masks returned by `Font.print(text)` are images. A [`Surface`](../src/rendering/surface.ts) extends `Image` with drawing methods. The game reuses one surface across frames. The renderer accepts the surface directly, or a still image. Recorders copy the pixels of any frame they keep.

```ts
import { DefaultResolution } from '../src/geometry.js';
import { surface } from '../src/rendering/surface.js';

const screen = surface(DefaultResolution);
const sky = screen.view(
  { left: 0, top: 0, width: 320, height: 200 },
  { left: 0, top: 0, width: 100, height: 50 },
);

sky.fill(0x0000aa);
sky.draw(100, 20, cloud, { height: 30 });
sky.draw(200, 100, font, 'HELLO', { height: 8, align: 'centre', color: 0xffffff });
```

- `screen.draw(x, y, sprite)` and `screen.draw(x, y, font, 'HELLO')` require both coordinates. The final options object is optional. Images and text use their native pixel size by default. Set one dimension to preserve proportions or both to stretch. Text defaults to left alignment and `SCREEN_COLORS.text` ink. It leaves existing pixels behind the letters unless you supply a background color.
- The default drawing coordinates run from 0 to 100 on each axis. `screen.view(area, frame)` maps the supplied area into a frame measured in percentages of the full image. It clips drawing to that frame. All views share the same pixels. The frame defaults to the whole image.
- The [camera](../src/playfield/camera.ts) follows a player jump part of the way up, never far. The panorama and every sprite move together under the fixed HUD. A following camera goes forward by a whole column and then rests. The drawing shows the street and everyone on it at the mean of the camera's latest places, so they glide by evenly. Someone waiting just past the left edge is held there until he comes in, and one who has left the street keeps his place on it until the turn is over. Landmarks, hits and scripts use the camera's own place. An impact nudges it up for one picture. The jump kick keeps its height when its hit box drops.
- The browser fits `DisplayAspectRatio` (4∶3) to the available space. Its renderer reports the fitted size in device pixels as `resolution` up to 960 × 720. On larger displays the browser scales that finished picture to fill the same space. Cards and streets use this size on their next draw. A held picture fits the new viewport immediately without a simulation update. The title, menu and score table use the same surface size as the street. A renderer without a viewport uses `DefaultResolution` (320 × 200).
- [Geometry](../src/geometry.ts) defines the logical world and text cells. A panorama’s aspect ratio and height in world units determine its width. Neither the device pixel ratio nor the output dimensions change the camera, clip points, text alignment or collisions. [Surface tests](../tests/surface.test.mjs) compare scenes across resolutions.

## The playfield

The game passes its street list to [`cast`](../src/playfield/cast.ts) once. A street’s `units` array contains the actual definitions used by its script. The cast collects those definitions, their companions and artwork, checking for conflicts before play starts. Each game owns the resulting lookup tables. A street can be reused without registering an enemy in the page or changing the playfield.

The game drives the simulation clock. Each level or restart gets a fresh playfield bound to a single street and checkpoint. Replacing the playfield cancels its suspended script and disposes its units. The shared timeout pulse, opponent search delay and pending camera effects carry across levels.

Every shipped unit has a file named after it. The player’s controls, moves, poses and reactions are in [`player.ts`](../src/units/player.ts). A definition can reuse a script, as the bomb drop does with Shorty’s, or bring other units through `companions`. The bulldog and the granny share the same speech bubble. The [shipped list](../src/units/families.ts) keeps the original artwork and entrance order. New street-specific units can load their PNGs from their own directories.

A unit decides **when** to strike, throw or change size. The playfield decides **whether** the move reaches a target or has space for a companion. A throw uses the same placement rules as a scripted entrance. If the street is full, a throw fails immediately and a scripted entrance can wait. The playfield records each arrival’s preset so the script can distinguish enemies that entered from opposite sides.

[`geometry.ts`](../src/geometry.ts) defines the logical view independently of the output resolution. Scenery and sprites fill the same 320 × 200 world view. The HUD overlays the top strip after the playfield draws. Raising the camera four units exposes the scenery normally hidden just behind the panel. The camera and street definitions share a column width. [Street definitions](authoring-streets.md#the-picture) join reusable scenery once at load time. The camera draws one continuous image, even across a join at a fractional scroll position. `panoramaColumns` scales the picture to the full world view height before measuring its width, so doubling both image dimensions leaves every checkpoint in place.

Horizontal positions wrap around a ring of 512 units. Rows and stored attack anchors wrap at 256. The second page tracks units outside the active area. Facing compares positions from the midpoint of the two return points. Hit tests use a separate seam at the middle of the second page. Exit actions use a unit’s last projected position, while movement uses its current position.

[`units/movement.ts`](../src/units/movement.ts) applies motion and remembers the side a unit left through, even if a reaction changes how it moves. [Unit geometry](../src/units/geometry.ts) applies the pose, facing and sprite offsets. The shared widths of a player and a double-width unit determine how far past each right edge a position counts as wrapped. The [landmark tests](../tests/landmarks.test.mjs) pin the measured limits.

[`playfield()`](../src/playfield/playfield.ts) owns the encounter, roster, camera, movement and [drawing](../src/playfield/drawing.ts). The game uses [`Playfield`](../src/playfield/index.ts) to open the checkpoint, scroll the previous picture away, play a turn, draw, stop or hide the street. During the opening the first poses stay visible while the camera advances. A shake temporarily displaces the camera for one picture. The camera restores the view even if presentation fails.

The encounter calls `enter` for scheduled arrivals. [`findStanding()`](../src/playfield/placement.ts) checks both the floor and the space above each place, trying the preferred side first. The playfield removes the first conflicting speech bubble before checking the other occupants. A refused attempt can therefore still change what the player sees. Leaving the roster releases the unit’s place automatically.

The playfield asks the attacker and each proposed target whether they accept a contact. An ordinary strike selects the first eligible target. An area hit visits all eligible targets in order. A unit can also decide which broadcasts to hear, how to respond to a grab and which reaction takes priority during a move. The game credits points and updates the HUD when the player gains a life.

Each pass through the roster starts with a snapshot of the live units. A unit that leaves before its turn is skipped. A newly launched prop waits until the next pass.

## Where content lives

| Kind of content                                                          | Where                                                                                                                                                                                                                                                                                          | What to touch to add one                                                                                                                                                               |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A street's encounter (who spawns, when)                                  | [`src/streets`](../src/streets), one file per street                                                                                                                                                                                                                                           | A generator over the encounter scene; [Authoring a street](authoring-streets.md)                                                                                                       |
| The list of playable streets                                             | [`SHIPPED_STREETS`](../src/streets/shipped-streets.ts)                                                                                                                                                                                                                                         | List order and the shipped `nextShippedStreetIndex` rule                                                                                                                               |
| A street's picture and background                                        | [`Street.columns`](../src/streets/engine/index.ts), [`assets/graphics/panoramas`](../assets/graphics/panoramas)                                                                                                                                                                                | Panorama files plus the street's `panorama` name                                                                                                                                       |
| Time limits, momentum, checkpoints                                       | the street's own definition                                                                                                                                                                                                                                                                    | Fields of the definition                                                                                                                                                               |
| Enemy poses, moves, decisions and hits                                   | One file per enemy in [`src/units/enemies`](../src/units/enemies). Fighters share [reactions](../src/units/enemies/reactions).                                                                                                                                                                 | [Authoring an enemy](authoring-enemies.md)                                                                                                                                             |
| What a hit reaches and does                                              | In the unit that delivers the hit, including the [player](../src/units/player.ts), made with [`hit`](../src/units/hit.ts); the impacts and signals are named in [`impact.ts`](../src/units/impact.ts) and [`signal.ts`](../src/units/signal.ts)                                                |                                                                                                                                                                                        |
| Spawns and positions                                                     | `enters` in the enemy's file; [`entry.ts`](../src/units/entry.ts) holds the places                                                                                                                                                                                                             | An edge with its health and, if it does not stay for good, its time                                                                                                                    |
| Sizes and places                                                         | [`unit-size.ts`](../src/units/unit-size.ts), [`findStanding`](../src/playfield/placement.ts)                                                                                                                                                                                                   | Which units can share the two places and the space above them                                                                                                                          |
| Sounds and music                                                         | [`src/sounds/`](../src/sounds/README.md)                                                                                                                                                                                                                                                       | One or more simultaneous parts per track, with its place in the mix said where it is exported                                                                                          |
| Core game numbers (lives, health, the jump's momentum, the game's speed) | [`parameters.ts`](../src/parameters.ts) (the rest stand as named constants beside their code), pinned by `tests/parameters.test.mjs`                                                                                                                                                           | A field of that object; byte wraps and layout geometry stay beside their code                                                                                                          |
| The demo player's moves                                                  | [`game/session.ts`](../src/game/session.ts)                                                                                                                                                                                                                                                    | A weighted gesture: the buttons to hold and how many polls to read them before choosing again                                                                                          |
| Screen text, font, HUD layout                                            | [`canvas-font.ts`](../src/rendering/canvas-font.ts) (whole lines in Press Start 2P), [`Game.showCard`](../src/game/game.ts) (card text in screen percentages), [`src/hud`](../src/hud) (the `hud()` panel holds the current displayed values and draws both stamina bars with `drawStamina()`) | Text rows, character spacing and glyph size                                                                                                                                            |
| Colors                                                                   | Pictures carry their own palettes. [`rendering/color.ts`](../src/rendering/color.ts) defines `SCREEN_COLORS` and the transparent pixel.                                                                                                                                                        | Add a named color to `SCREEN_COLORS`                                                                                                                                                   |
| Title, splash and scores pictures                                        | [`assets/graphics`](../assets/graphics)                                                                                                                                                                                                                                                        | [`shipped-artwork.mjs`](../tools/build/shipped-artwork.mjs) decodes the PNGs. [`browserGame()`](../src/browser-game.ts) passes these pictures to the game using `GameOptions.artwork`. |

## Rules that hold everywhere

- **Use world coordinates.** Horizontal positions wrap at 512 world units. Rows and stored anchors wrap at 256. Use [the shared helpers](../src/geometry.ts) and let the renderer map positions to pixels.
- **Preserve update order.** Units act from newest to oldest, with the player last. Check facing at refresh, linked follow-ups and the order of sound requests. See [encounters and scoring](evidence/compatibility.md#encounters-and-scoring) for the roster.
- **Change one component at a time.** Use [focused tests](verifying-gameplay.md) to check the affected rules and [browser checks](../tests/browser-e2e/README.md) to check what the player sees and hears. Run [project verification](../AGENTS.md#verification) before committing.
- **Keep historical evidence separate.** Runtime code describes streets, encounters and units. The [test adapters](../tests/adapters/) translate the few historical formats still used in rule tables and audio checks.
