# How effects interrupt each other

[Gameplay](../index.md) › [Music and effects](index.md)

A pitched effect takes over from the [music](index.md). The theme waits at its current place. Only a higher-priority effect can take over from another effect. Equal or lower requests are discarded. Each effect starts fresh. An interrupted effect is lost. The first audio update after the last audible part returns to the next notes of the theme. A silent tail leaves the speaker free for the next request.

## Priority order

Read this table from the weakest requests to the strongest. Effects on the same row have equal priority.

| Sound                        | What requests it                                                                                                 |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Punch, headbutt or knockback | A short punch, a successful headbutt, a spinning kick, a shove or the strain of lifting a heavy opponent         |
| Footfall or turn             | A jump landing, a gorilla landing or Granny turning                                                              |
| Knee drive                   | Repeated blows while holding a fighter                                                                           |
| Knife swing or thrust        | The changing cuts of the [thug](../units/enemies.md#thug)                                                        |
| Jump                         | Taking off for a [jump or jumping kick](../units/player.md)                                                      |
| Award or purse               | Catching a heart, earning a life or Granny launching her purse                                                   |
| Bark                         | The bulldog stopping to bark                                                                                     |
| Heavy hit                    | A long punch landing, a low blow, an airborne hit or the player spinning back                                    |
| Overhead hold                | Lifting and holding an opponent                                                                                  |
| Blast or recovery            | A bomb going off, a motorcycle crashing or the rider recovering                                                  |
| Finish                       | Throwing the [held fighter](../units/combat.md#holds-and-releases) or the player going down at the end of a life |

## A jump

High and low parts rise together while another changes pitch in a step. The landing has lower priority than the jump. If the jump sound is still playing when you touch down, you won't hear the landing. See the [jump and landing timing diagram](index.md#what-happens-during-a-fight).

## Impact sounds

A low grab or spin kick triggers [knockback](../../../src/sounds/effects/knockback.json). A falling accent sounds above the low thump so the grab carries on small speakers. Other punches and kicks use their own [decay times](../../../src/sounds/README.md#how-a-hit-takes-over-the-tune). The tune resumes when the bass fades, about 220 ms after the grab.

## The Thug’s knife

The [thrust](../../../src/sounds/effects/thug-middle-strike.json) and [slash](../../../src/sounds/effects/thug-outer-strike.json) start with a sharp chirp, followed by a lower, descending whistle. The thrust lasts about 220 ms and the wider slash about 390 ms. A heavy hit can take over when the blade connects.

## A hold and throw

A high accent and a sliding part fade as a changing lower pattern takes over. Asking for the hold again leaves the loop running. Releasing it brings in a separate finishing phrase with falling pitches. A broken hold can stop the loop early. Stopping a particular effect leaves a different effect alone.

Follow the [hold and release](../units/combat.md#holds-and-releases) across the sound parts.

| Part         | At the catch         | While you hold               | When you throw                            |
| ------------ | -------------------- | ---------------------------- | ----------------------------------------- |
| High notes   | A high note starts   | The accent fades away        | The phrase dips, rises and fades          |
| Middle part  | A lower note answers | A short pattern repeats      | A sliding tone fades out                  |
| Sliding part | A brief rest         | A glide joins in and fades   | The last slide dies away                  |
| Bass accents | Enter between notes  | Mark the gaps in the pattern | Stop as the throw begins                  |
| Theme        | Pauses in place      | Waits                        | Resumes as the finishing phrase fades out |

A blast can interrupt the loop. Requests to repeat the loop during the blast are discarded. The finishing phrase has enough priority to cut across either sound.

## The award chord

A [heart](../units/objects.md#heart-or-bomb) and an [extra life](../scoring.md#extra-lives) use the same award chord. Catching a heart follows ordinary priority. Earning a life clears the current effect first so the award can play, unless that chord is already selected. Repeated awards leave the chord playing.

## The sound of a shake

On a successful headbutt the view jumps at contact. An 80 ms burst covers the start of the rumble, which ends as the player pulls back after 167 ms. A miss produces neither sound nor shake.

The short impact noise follows the [shake](../streets/scrolling.md#shaking-the-view) independently of pitched effects. The browser briefly mutes the tones while the noise plays. A bomb can therefore produce both the sharp impact and the pitched blast. The noise doesn't replace the selected tune or effect.

```mermaid
sequenceDiagram
    participant B as Bomb
    participant T as Pitched sound
    participant V as View
    B->>V: Request a shake
    B->>T: Request the blast
    V->>V: Shake the street
    Note over T,V: Impact noise briefly covers the tones
    V->>V: Settle the picture
    Note over T,V: Any tone still playing becomes audible again
```

The [sound switches](index.md#sound-switches) let you listen to the effects with the theme turned off.
