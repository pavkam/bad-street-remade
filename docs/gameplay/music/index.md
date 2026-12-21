# Music and sound effects

[Gameplay](../index.md)

The title, menu and fights share a looping [street theme](../../../src/sounds/street-theme.ts). The title picks up partway through the refrain. It is heard from your first key press or tap, wherever the tune has got to by then. The arrangement plays at 128 beats per minute. The melody is calling out a fanfare while the accompaniment is already walking underneath it. Switching [streets](../streets/index.md) keeps the theme's place.

## How the parts fit together

- The bass repeats a pulse and answers it with a variation.
- The accompaniment plays broken chords, changes harmony, turns back and settles into a walking line.
- The upper voice echoes the pulse, joins the walking line, then climbs into the fanfare. A call, a run, a repeated call and a closing phrase lead back to the opening pattern.

Each part has its own rhythm. Every new note is struck afresh, after a gap of a few milliseconds, so a run of equal notes is heard as separate notes. Only a slur or a held note carries on unbroken. A rest leaves the other voices playing. Held notes carry a sound forward, slides bend it toward another pitch and vibrato makes it waver. The sounding parts share the available volume. The game's clock advances the music even while a menu or stage card stays still.

```mermaid
flowchart TD
    Bass[Bass pulse and answer] --> Mix[Voices sound together]
    Chords[Broken chords and walking line] --> Mix
    Lead[Upper melody and fanfare] --> Mix
    Mix --> Theme[Street theme]
    Theme -->|Effect takes over| Hold[Keep the place of every part]
    Hold -->|Last part falls quiet, resume together| Mix
```

Listen for the accompaniment and melody playing the same walking pattern. The bass keeps its pulse as the melody branches off into the fanfare. The parts can overlap within the theme. A [pitched effect](effects.md) takes over from the whole theme. Listen for the notes sliding into the hit. The same voices can change from a square wave to a softer triangle or a raspy sawtooth as they bend. A part coming out of silence starts directly on its first note.

## What happens during a fight

A [jump](../units/player.md#moving) can interrupt the music. The [priority of the new effect](effects.md#priority-order) decides whether it can replace the jump.

```mermaid
sequenceDiagram
    participant P as Player
    participant M as Theme
    participant E as Effect
    M->>M: Play the current phrase
    P->>E: Jump
    Note over M,E: Theme waits while jump sounds
    P->>E: Land while jump still sounds
    E->>E: Ignore the lower priority landing
    E-->>M: Last part finishes
    M->>M: Continue the phrase immediately
```

If the jump has already finished when you land, the landing can sound. A [shake](effects.md#the-sound-of-a-shake) can briefly cover either sound.

## Sound switches

Open the main menu or press **Esc** during play. **All Sound** controls every sound. Switch **Music** off to keep effects and silence the theme. If **Music** reads **Muted**, turning **All Sound** back on will bring the theme back. The **F1** and **F2** shortcuts also operate these switches. Muting pauses the affected playback. Returning to the [menu](../modes.md) selects music again. Entering play stops a lingering death sound if it's still selected.
