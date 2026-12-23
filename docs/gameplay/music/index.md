# Music and sound effects

[Gameplay](../index.md)

The title, menu and fights share a looping [street theme](../../../src/sounds/street-theme.ts). The title picks up partway through the refrain. It is heard from your first key press or tap, wherever the tune has got to by then. The arrangement plays at an easy marching pace, set by `PLAYBACK_BPM` in [the parameters](../../../src/parameters.ts). The melody is calling out a fanfare while the accompaniment is already walking underneath it. Switching [streets](../streets/index.md) keeps the theme's place.

## How the parts fit together

- The bass repeats a pulse and answers it with a variation.
- The accompaniment plays broken chords, changes harmony, turns back and settles into a walking line.
- The upper voice echoes the pulse, joins the walking line, then climbs into the fanfare. A call, a run, a repeated call and a closing phrase lead back to the opening pattern.

Each part has its own rhythm. Every new note is struck afresh, after a gap of a few milliseconds, so a run of equal notes is heard as separate notes. Only a slur or a held note carries on unbroken. A rest leaves the other voices playing. Held notes carry a sound forward, slides bend it toward another pitch and vibrato makes it waver. The sounding parts share the available volume. The game's clock advances the music even while a menu or stage card stays still.

The tune keeps its written time however busy the page is. Each of its notes sounds a tenth of a second after it is due, so a page that wakes late by less than that still places it exactly. Effects do not wait: they sound the moment they are asked for. Muting the music or the sound also takes effect at once.

Listen for the accompaniment and melody playing the same walking pattern. The bass keeps its pulse as the melody branches off into the fanfare. The parts can overlap within the theme. A [pitched effect](effects.md#pitched-sounds) plays beside it and starts the moment it is asked for.

## What happens during a fight

Every sound plays when the fight asks for it, to its end, over the theme and over the other sounds. None is dropped, and none cuts another off, not even a second one of the same kind. A sound ends early only when its own owner ends it, as the whirl of an overhead hold does when the hold is over.

Importance only decides how loud each sound sits. While one plays, everything that ranks under it is turned down a little, and swells back when it has passed. Nothing falls silent.

- **The fighting** ranks highest: punches, kicks, grabs, slams, landings, shoves, barks, blasts and the hit of a shaking screen. Under a blow the music and the longer sounds drop to about three fifths of their level for as long as it rings.
- **The long sounds** rank in the middle: Granny's purse [turning and flying](effects.md#pitched-sounds), the [whirl of the overhead hold](effects.md#percussive-sounds), the jump, the fall that ends a life, the returning engine and the [award fanfare](effects.md#the-award-fanfare). Under them the music drops to about two fifths and loses its highest edge.
- **Small steps**, the bulldog's paws, claws and leap and the Dribbler's bouncing ball, rank with the long sounds: a blow turns them down. They come so often that the music does not dip for them.
- **The music** lies under everything.

So a kick during Granny's purse turns her down for a moment, and the music stays under both. A drop takes a few milliseconds and the swell back about a quarter of a second. The melody stays bright enough to follow while ducked. The hit of a shaking screen sounds the same every time.

## Sound switches

Open the main menu or press **Esc** during play. **All Sound** controls every sound. Switch **Music** off to keep effects and silence the theme. If **Music** reads **Muted**, turning **All Sound** back on will bring the theme back. The **F1** and **F2** shortcuts also operate these switches. **All Sound** cuts every sound short. **Music** lets the effects ring on. Returning to the [menu](../modes.md) selects music again. Entering play stops a lingering death sound if it's still selected.
