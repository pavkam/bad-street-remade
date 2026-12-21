# Music and sound effects

[Gameplay](../index.md)

The title, menu and fights share a looping [street theme](../../../src/sounds/street-theme.ts). The title picks up partway through the refrain. It is heard from your first key press or tap, wherever the tune has got to by then. The arrangement plays at an easy marching pace, set by `PLAYBACK_BPM` in [the parameters](../../../src/parameters.ts). The melody is calling out a fanfare while the accompaniment is already walking underneath it. Switching [streets](../streets/index.md) keeps the theme's place.

## How the parts fit together

- The bass repeats a pulse and answers it with a variation.
- The accompaniment plays broken chords, changes harmony, turns back and settles into a walking line.
- The upper voice echoes the pulse, joins the walking line, then climbs into the fanfare. A call, a run, a repeated call and a closing phrase lead back to the opening pattern.

Each part has its own rhythm. Every new note is struck afresh, after a gap of a few milliseconds, so a run of equal notes is heard as separate notes. Only a slur or a held note carries on unbroken. A rest leaves the other voices playing. Held notes carry a sound forward, slides bend it toward another pitch and vibrato makes it waver. The sounding parts share the available volume. The game's clock advances the music even while a menu or stage card stays still.

Listen for the accompaniment and melody playing the same walking pattern. The bass keeps its pulse as the melody branches off into the fanfare. The parts can overlap within the theme. A [pitched effect](effects.md#pitched-sounds) plays on voices of its own. Its first notes slide out of the notes the theme is playing. A part coming out of silence starts directly on its first note.

## What happens during a fight

The music never stops for a sound. It keeps time underneath and makes room: it drops to well under half its level and loses its highest edge within a few milliseconds, then swells back over about a quarter of a second. The melody stays bright enough to follow in the thick of a fight.

- A [percussive sound](effects.md#percussive-sounds) holds the theme down for a little over half its length. Its tail rings over the returning music.
- A held strike holds the theme down for as long as the grip lasts.
- A [pitched effect](effects.md#pitched-sounds) holds it down until its last note.
- The hit of a shaking screen is heard with whatever else is playing. It sounds the same every time.

Stopping an effect lets the music swell back from wherever it had got to. No phrase starts over.

## Sound switches

Open the main menu or press **Esc** during play. **All Sound** controls every sound. Switch **Music** off to keep effects and silence the theme. If **Music** reads **Muted**, turning **All Sound** back on will bring the theme back. The **F1** and **F2** shortcuts also operate these switches. Muting pauses the affected playback. Returning to the [menu](../modes.md) selects music again. Entering play stops a lingering death sound if it's still selected.
