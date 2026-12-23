# Sounds

[Gameplay](../index.md) › [Music and effects](index.md)

There are two kinds of effect. **Percussive sounds** are the fighting: punches, throws, leaps, falls, knife swishes, barks and blasts. **Pitched sounds** are the jump, Granny turning and her flying purse. Both are recordings, so a sound starts the moment it is asked for and is the same every time. Everything [mixes](index.md#what-happens-during-a-fight), and the music carries on underneath.

## What you hear when

| What happens                                                                                    | What you hear                                                                   |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| You jump, standing or running                                                                   | The rising jump tune, then a landing thud                                       |
| Your punching combination                                                                       | A punch, whether or not it connects                                             |
| Your two-handed punch lands                                                                     | A heavy punch                                                                   |
| You headbutt                                                                                    | A grab, then the butt and a shake. A miss is silent                             |
| You grab low                                                                                    | A grab, then the shove as the opponent goes                                     |
| You lift someone overhead                                                                       | A grab, a whirl while the fight cloud turns, then the throw tumbling into a bam |
| The one you lift is too heavy                                                                   | A grab, then a shove as you collapse under them, with a shake                   |
| You slam someone                                                                                | A grab, then a slam                                                             |
| You swing someone                                                                               | A grab, then a swish for every swing                                            |
| You drive your knee                                                                             | A grab, then a knee for each blow                                               |
| You turn through with the knee                                                                  | A grab, then a kick                                                             |
| Your rising low blow                                                                            | A swish as you leap, a kick where it lands                                      |
| Your spinning kick                                                                              | A swish as the leg comes round, a kick where it lands                           |
| Your slap                                                                                       | A swish as the hand comes round, a slap where it lands                          |
| Your ear clap                                                                                   | A swish as the arms swing in, a double clap and a ringing where the palms land  |
| Your uppercut                                                                                   | A swish as the fist comes up, a thump that rises where it lands                 |
| Your dust kick                                                                                  | A scuff of the shoe and a hiss of grit                                          |
| Your flying kick                                                                                | A leap, then a kick where it lands                                              |
| An enemy is pushed back                                                                         | A shove                                                                         |
| An enemy is struck low or in the air                                                            | A kick                                                                          |
| You are spun round or knocked down where you stand                                              | A spin                                                                          |
| You are thrown or slide along the ground                                                        | A slam; a fall with a falling tune if it was your last stamina                  |
| The [thug](../units/enemies.md#thug) thrusts                                                    | A knife swish                                                                   |
| The thug swings or slashes                                                                      | A heavier slash                                                                 |
| [Granny](../units/enemies.md#granny) swings or turns her purse                                  | A jingle for every turn of it                                                   |
| Granny throws her purse                                                                         | A whistle that plays out, even once the purse has landed                        |
| The [bulldog](../units/enemies.md#bulldog) barks                                                | Barks                                                                           |
| The bulldog trots                                                                               | A scratch of claws as it pushes off, a patter of paws as it comes down          |
| The bulldog leaps                                                                               | A grunt and a rush of air, then its paws on the pavement                        |
| The [Cat](../units/cat.md) leaps                                                                | A yowl                                                                          |
| The [Old man](../units/old-man.md) swings his cane; the [Pimp](../units/pimp.md) pokes with his | A thin whoosh and a woody knock                                                 |
| The [Cat lady](../units/cat-lady.md) calls her cat                                              | A quick pss, pss, pss                                                           |
| The Pimp backhands                                                                              | The thug's heavier slash                                                        |
| The Pimp calls a girl                                                                           | A two-note whistle through the fingers                                          |
| The Street girl's gum bursts                                                                    | A swelling hum, then a pop                                                      |
| The [Businessman](../units/businessman.md) swings his briefcase                                 | A heavy swoosh, a thud and the click of the clasp                               |
| The Businessman throws his phone                                                                | The phone ringing as it flies                                                   |
| The [Street girl](../units/street-girl.md) swings her handbag                                   | A swish and the jingle of its chain                                             |
| The Street girl throws her shoe                                                                 | A rising whistle                                                                |
| The [Black Belt](../units/enemies.md#black-belt) rolls into you and spins you round             | A dizzy whirl, slower with each of the three turns                              |
| The gorilla swings his arms                                                                     | A heavy rush of air with each arm                                               |
| The gorilla throws a banana                                                                     | A whirl that rises as it goes                                                   |
| The Black Belt punches                                                                          | A snap of the sleeve and a short shout, once for each blast                     |
| The [Bruiser](../units/bruiser.md) bumps with his belly                                         | A thud that wobbles after                                                       |
| The [Dribbler](../units/dribbler.md) walks                                                      | His ball meeting the street                                                     |
| The Dribbler throws his ball                                                                    | A smack of the palm and a rush of air                                           |
| [Shorty](../units/shorty.md) opens his coat                                                     | A flap of cloth and a jingle                                                    |
| The [gorilla](../units/enemies.md#gorilla) lands                                                | A thud and a shake                                                              |
| The [bomb](../units/objects.md#heart-or-bomb) goes off                                          | A shake, a blast and your slam                                                  |
| The [biker](../units/enemies.md#biker) is flung away                                            | A shove, then a blast as the motorcycle crashes                                 |
| The biker comes back                                                                            | The engine                                                                      |
| You catch a heart or [earn a life](../scoring.md#extra-lives)                                   | The award fanfare                                                               |

## Percussive sounds

Every punch, grab, swish and fall is made of synthesized thumps, filtered noise and short glides, held as layers in [effects/](../../../src/sounds/effects/). Several carry a short tune or tone over the thump, and four run longer than a blow: the fall that ends a life (a descending line), the blast (a ringing G), the returning engine (a rising rev) and the overhead throw (a tumbling phrase). They mix: none is dropped or cut off because another is playing, not even by a second strike of the same sound. What ranks under a sound is [turned down](index.md#what-happens-during-a-fight) while it rings.

| Sound                                                                                                                                                                                                                            | What requests it                                                                                                                                                                                  |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Punch](../../../src/sounds/effects/punch.json) and [heavy punch](../../../src/sounds/effects/heavy-punch.json)                                                                                                                  | The two short punches; a long punch landing                                                                                                                                                       |
| [Kick](../../../src/sounds/effects/kick.json)                                                                                                                                                                                    | A jumping kick, spinning kick, turning knee or rising low blow landing                                                                                                                            |
| [Shove](../../../src/sounds/effects/shove.json) and [headbutt](../../../src/sounds/effects/headbutt.json)                                                                                                                        | A low grab, a push or a failed lift; the butt of the head                                                                                                                                         |
| [Knee drive](../../../src/sounds/effects/knee-drive.json)                                                                                                                                                                        | Each blow while holding a fighter                                                                                                                                                                 |
| [Leap](../../../src/sounds/effects/leap.json) and [landing](../../../src/sounds/effects/landing.json)                                                                                                                            | Taking off into a flying kick; touching down                                                                                                                                                      |
| [Knife thrust](../../../src/sounds/effects/knife-thrust.json) and [slash](../../../src/sounds/effects/slash.json)                                                                                                                | The changing cuts of the [thug](../units/enemies.md#thug)                                                                                                                                         |
| [Player hurt](../../../src/sounds/effects/player-hurt.json) and [fall](../../../src/sounds/effects/player-down.json)                                                                                                             | Any blow that hurts the player, from a fist or from something thrown; the player going down for good                                                                                              |
| [Bark](../../../src/sounds/effects/bulldog-bark.json), [blast](../../../src/sounds/effects/explosion.json) and [engine](../../../src/sounds/effects/motorcycle-engine.json)                                                      | The bulldog; a bomb or a crashing motorcycle; the rider coming back                                                                                                                               |
| [Slap](../../../src/sounds/effects/slap-hit.json), [ear clap](../../../src/sounds/effects/ear-clap-hit.json), [uppercut](../../../src/sounds/effects/uppercut-hit.json) and [scuff](../../../src/sounds/effects/dust-scuff.json) | The player's four newer moves: the first three where they land, the scuff as the foot goes                                                                                                        |
| [Yowl](../../../src/sounds/effects/cat-yowl.json), [cane](../../../src/sounds/effects/cane.json), [briefcase](../../../src/sounds/effects/briefcase.json) and [handbag](../../../src/sounds/effects/handbag.json)                | The Cat leaping; the Old man and the Pimp; the Businessman; the Street girl                                                                                                                       |
| [Gorilla swing](../../../src/sounds/effects/gorilla-swing.json), [player spin](../../../src/sounds/effects/player-spin.json) and [kitty call](../../../src/sounds/effects/kitty-call.json)                                       | Each arm the gorilla throws, whether it lands or not; the player turned three times by the Black Belt's roll; the Cat lady as she comes on                                                        |
| [Paws](../../../src/sounds/effects/dog-paws.json), [claws](../../../src/sounds/effects/dog-claws.json) and [dog's leap](../../../src/sounds/effects/dog-leap.json)                                                               | The bulldog coming down, pushing off and leaping, while it is in view. They are quiet, and the music does not dip for them                                                                        |
| [Banana throw](../../../src/sounds/effects/banana-throw.json), [karate punch](../../../src/sounds/effects/karate-punch.json) and [belly bump](../../../src/sounds/effects/belly-bump.json)                                       | The gorilla letting go of a banana; each blast of the Black Belt; the Bruiser, whether he reaches you or not                                                                                      |
| [Ball throw](../../../src/sounds/effects/ball-throw.json), [ball bounce](../../../src/sounds/effects/ball-bounce.json) and [coat flap](../../../src/sounds/effects/coat-flap.json)                                               | The Dribbler throwing, and walking while he is in view, as quiet as the paws; Shorty opening his coat                                                                                             |
| [Screech](../../../src/sounds/effects/cat-screech.json)                                                                                                                                                                          | The Cat on the player's face, once for each turn of its paws                                                                                                                                      |
| [Flying phone](../../../src/sounds/effects/phone-ring.json) and [shoe](../../../src/sounds/effects/shoe-whistle.json)                                                                                                            | What the Businessman and the Street girl throw; the [whistle](../../../src/sounds/effects/pimp-whistle.json) is the Pimp's, the [gum](../../../src/sounds/effects/gum-pop.json) the Street girl's |

Lifting and holding a fighter spins both into a cloud with a [high whirl](../../../src/sounds/effects/fight-cloud.json) that repeats with each turn of the arms: mostly a G5 (784 Hz), dipping to a low G2 (98 Hz) twice a turn, over a faint rush of air. It stops when the throw, a blow or a pause ends the hold, and by itself if the move stops asking for it. The [throw](../../../src/sounds/effects/overhead-toss.json) runs straight on from it in the rhythm of the original: the same G5 twice, a C♯5, then two falling pairs, each heavier than the one before, and half a second after the release one big hit over a low C and a ringing G4.

## Holds, swings and slams

Catching an opponent for a headbutt, low grab, knee drive, turning knee, lift, slam or swing gives a [grab](../../../src/sounds/effects/grab.json). Every [swing](../../../src/sounds/effects/swing.json) of a held opponent swishes, as do the leg coming round in a spinning kick and the leap of a rising low blow. A piledriver, and the player hitting the ground after a heavy blow, land with a [slam](../../../src/sounds/effects/slam.json).

## Pitched sounds

A pitched effect plays over the theme, beside any other effect. It turns the music [down](index.md#what-happens-during-a-fight) until its last note, and the fighting turns it down in turn.

The player's [jump](../../../src/sounds/effects/jump.json) is a rising pitched score. Taking off into a flying kick is the percussive leap instead, so no rising tone rings over the kick.

Each turn of Granny's purse rings its own jingle, over the tail of the one before, both when she winds up to throw and when she shows it off. The whistle of a thrown purse plays to its end.

## The award fanfare

A [heart](../units/objects.md#heart-or-bomb) and an [extra life](../scoring.md#extra-lives) use the same [fanfare](../../../src/sounds/effects/extra-life.json): five quick notes up the chord of C, then a high C that rings out with a sparkle over it, a second and a half in all. The original held two notes for two seconds. It plays with the fight like any other sound, and a second award rings beside it.

## The sound of a shake

On a successful headbutt the view jumps at contact. A short burst covers the start of the rumble, which ends as the player pulls back. A miss produces neither sound nor shake.

The short impact noise follows the [shake](../streets/scrolling.md#shaking-the-view) independently of the effects. The theme and whatever else is sounding carry on under it. A bomb can therefore produce both the sharp impact and the blast. It doesn't replace the tune or any effect.

The [sound switches](index.md#sound-switches) let you listen to the effects with the theme turned off.
