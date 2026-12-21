# Sounds

[Gameplay](../index.md) › [Music and effects](index.md)

There are two kinds of effect. **Percussive sounds** are the fighting: punches, throws, leaps, falls, knife swishes, barks and blasts. **Pitched sounds** are the jump, Granny turning, her flying purse and the award chord. The music [carries on underneath](index.md#what-happens-during-a-fight) both kinds.

## What you hear when

| What happens                                                      | What you hear                                                  |
| ----------------------------------------------------------------- | -------------------------------------------------------------- |
| You jump, standing or running                                     | The rising jump tune, then a landing thud                      |
| Your punching combination                                         | A punch, whether or not it connects                            |
| Your two-handed punch lands                                       | A heavy punch                                                  |
| You headbutt                                                      | A grab, then the butt and a shake. A miss is silent            |
| You grab low                                                      | A grab, then the shove as the opponent goes                    |
| You lift someone overhead                                         | A grab, a whoosh with each turn of the arms, then the throw    |
| The one you lift is too heavy                                     | A grab, then a shove as you collapse under them, with a shake  |
| You slam someone                                                  | A grab, then a slam                                            |
| You swing someone                                                 | A grab, then a swish for every swing                           |
| You drive your knee                                               | A grab, then a knee for each blow                              |
| You turn through with the knee                                    | A grab, then a kick                                            |
| Your rising low blow                                              | A swish as you leap, a kick where it lands                     |
| Your spinning kick                                                | A swish as the leg comes round, a kick where it lands          |
| Your flying kick                                                  | A leap, then a kick where it lands                             |
| An enemy is pushed back                                           | A shove                                                        |
| An enemy is struck low or in the air                              | A kick                                                         |
| You are spun round or knocked down where you stand                | A spin                                                         |
| You are thrown or slide along the ground                          | A slam; a fall with a falling tune if it was your last stamina |
| The [thug](../units/enemies.md#thug) thrusts                      | A knife swish                                                  |
| The thug swings or slashes                                        | A heavier slash                                                |
| [Granny](../units/enemies.md#granny) turns, then throws her purse | A jingle, then a whistle that stops when the purse hits you    |
| The [bulldog](../units/enemies.md#bulldog) barks                  | Barks                                                          |
| The [gorilla](../units/enemies.md#gorilla) lands                  | A thud and a shake                                             |
| The [bomb](../units/objects.md#heart-or-bomb) goes off            | A shake, a blast and your slam                                 |
| The [biker](../units/enemies.md#biker) is flung away              | A shove, then a blast as the motorcycle crashes                |
| The biker comes back                                              | The engine                                                     |
| You catch a heart or [earn a life](../scoring.md#extra-lives)     | The award chord                                                |

## Percussive sounds

Every punch, grab, swish and fall is made of synthesized thumps, filtered noise and short glides, held as layers in [effects/](../../../src/sounds/effects/). Several carry a short tune or tone over the thump, and three run longer than a blow: the fall that ends a life (a descending line), the blast (a ringing G) and the returning engine (a rising rev). Each one is rendered once and replayed, so it sounds the same every time. They mix: none is dropped or cut off because another is playing, and the tune carries on. A second strike of the same sound replaces the tail of the first with a fade of a few milliseconds.

| Sound                                                                                                                                                                  | What requests it                                                       |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| [Punch](../../../src/sounds/effects/punch.json) and [heavy punch](../../../src/sounds/effects/low-hit.json)                                                            | The two short punches; a long punch landing                            |
| [Kick](../../../src/sounds/effects/kick.json)                                                                                                                          | A jumping kick, spinning kick, turning knee or rising low blow landing |
| [Shove](../../../src/sounds/effects/knockback.json) and [headbutt](../../../src/sounds/effects/headbutt.json)                                                          | A low grab, a push or a failed lift; the butt of the head              |
| [Knee drive](../../../src/sounds/effects/knee-drive.json)                                                                                                              | Each blow while holding a fighter                                      |
| [Leap](../../../src/sounds/effects/leap.json) and [landing](../../../src/sounds/effects/landing.json)                                                                  | Taking off into a flying kick; touching down                           |
| [Knife thrust](../../../src/sounds/effects/thug-middle-strike.json) and [slash](../../../src/sounds/effects/thug-outer-strike.json)                                    | The changing cuts of the [thug](../units/enemies.md#thug)              |
| [Spin](../../../src/sounds/effects/spinning-hit.json) and [fall](../../../src/sounds/effects/knockdown.json)                                                           | A blow spinning the player round; the player going down for good       |
| [Bark](../../../src/sounds/effects/bulldog-attack.json), [blast](../../../src/sounds/effects/fuse-impact.json) and [engine](../../../src/sounds/effects/recovery.json) | The bulldog; a bomb or a crashing motorcycle; the rider coming back    |

Lifting and holding a fighter rings a [whoosh](../../../src/sounds/effects/held-strike.json) that repeats with each turn of the arms. It stops when the throw, a blow or a pause ends the hold, and by itself if the move stops asking for it. The [throw](../../../src/sounds/effects/held-strike-finale.json) answers with a longer swish and a heavy thud.

## Holds, swings and slams

Catching an opponent for a headbutt, low grab, knee drive, turning knee, lift, slam or swing gives a [grab](../../../src/sounds/effects/grab.json). Every [swing](../../../src/sounds/effects/swing.json) of a held opponent swishes, as do the leg coming round in a spinning kick and the leap of a rising low blow. A body slam, and the player hitting the ground after a heavy blow, land with a [slam](../../../src/sounds/effects/slam.json).

## Pitched sounds

A pitched effect plays over the theme on voices of its own, while the theme keeps time, [ducked](index.md#what-happens-during-a-fight). Only a higher-priority pitched effect can take over from another; equal or lower requests are discarded. The first audio update after the last audible part lets the theme swell back.

The player's [jump](../../../src/sounds/effects/jump.json) is a rising pitched score. Taking off into a flying kick is the percussive leap instead, so no rising tone rings over the kick.

Granny turning has the priority of a footfall. The jump, the award and Granny's purse come above it. The whistle of a thrown purse ends when the purse hits the player, so her next spin is heard.

## The award chord

A [heart](../units/objects.md#heart-or-bomb) and an [extra life](../scoring.md#extra-lives) use the same award chord. Catching a heart follows ordinary priority. Earning a life clears the current effect first so the award can play, unless that chord is already selected. Repeated awards leave the chord playing.

## The sound of a shake

On a successful headbutt the view jumps at contact. A short burst covers the start of the rumble, which ends as the player pulls back. A miss produces neither sound nor shake.

The short impact noise follows the [shake](../streets/scrolling.md#shaking-the-view) independently of the effects. The theme and whatever else is sounding carry on under it. A bomb can therefore produce both the sharp impact and the blast. It doesn't replace the selected tune or effect.

The [sound switches](index.md#sound-switches) let you listen to the effects with the theme turned off.
