# Thug

[Gameplay](../index.md) › [Units](index.md) › [Enemies](enemies.md)

![A thug with a white quiff, a dark suit and a knife](../../../assets/graphics/sprites/thug/walk-long-stride.png)

A white quiff, a sharp suit and a knife he is very pleased with. He is the street's bread and butter. See the [sprites](../../../assets/graphics/sprites/thug/). The rules live in [thug.ts](../../../src/units/enemies/thug.ts).

## Health

Low; a bit more if he comes from the left. The exact values are `health` and `timeoutMilliseconds` in the file above, with his habits in `DECLINE_PERCENT`, `KEEP_HEADING_PERCENT` and `ATTACK_PERCENT`.

## How he moves and decides

He walks a little faster than you, and can rush faster still. When he stops to pick a cut he plants both feet, knife low. The street picks how he arrives:

- **A plain walk-on** ambles up and then, nearly half the time, lets you pass instead of attacking; otherwise one thrust.
- **A patrol** paces back and forth, turning around now and then, and sometimes stops to swing. He always comes into view before he does either.
- **Blade up**, he steps just onto the screen and waits there with the knife raised, breathing. Come within his reach and he runs through the whole knife routine.
- **A rush** closes fast, strikes ahead and behind, and backs off.
- **A slow or repeated approach** runs through the whole knife routine. Some end with crossing slashes, out and back.

## Attacks

| Attack              | Reach                            | What it costs you      |
| ------------------- | -------------------------------- | ---------------------- |
| Thrust, high or low | A bit past arm's length          | One or two teeth       |
| Overhead swing      | Longest, high up                 | One or two teeth       |
| Crossing slashes    | Out in front, then back past you | One or two teeth a cut |

The knife is a [shared-space attack](objects.md#attacks-that-stay-with-the-fighter), and it vanishes if he changes moves. A [standing jump](player.md#moving) usually makes him flinch, after which he carries on.

## What your moves do

Which street gives which move is in the [attack table](player.md#attacks-by-street).

| Your move               | What happens                                                              |
| ----------------------- | ------------------------------------------------------------------------- |
| Punching combination    | Staggers back a few steps                                                 |
| Headbutt                | Is caught, butted and skids away                                          |
| Grab and swing          | Swings to and fro while you hold, then flies off; the throw hurts most    |
| Knee drive              | Is held while your knee drains teeth round by round                       |
| Rising low blow         | Is knocked skidding                                                       |
| Turning knee            | Is flung up and over                                                      |
| Overhead lift and throw | Goes overhead into a fight cloud that drains teeth, then gets thrown      |
| Two-handed punch        | Is sent sliding a long way                                                |
| Jumping kick            | Loses a little and skids                                                  |
| Piledriver              | Is hoisted, dropped on the head and stays down a while                    |
| Slap                    | Loses a little and skids                                                  |
| Uppercut                | Is sent sliding a long way                                                |
| Ear clap                | Staggers back a few steps                                                 |
| Dust kick               | Stops and rubs both eyes for a moment, but only the first time            |
| Spinning kick           | Is knocked skidding                                                       |
| Low grab                | Is shoved to the floor and stays there while you hold, with no teeth lost |

## Leaving and dying

Run him out of fangs and he lies still for a moment, then disappears. If he stays about half a minute, or the street calls time, he walks off to the left.

## Face, sounds and words

His portrait in the status panel is his own. You hear a knife swish for thrusts and a heavier one for swings and slashes. He may say "oi", "meh", "hmph", "ha", "wha", "huh", "yikes", "ow" or "bruh".

## Where you meet them

In the order of the route: [One](../streets/index.md#street-one), [Two](../streets/index.md#street-two), [Three](../streets/index.md#street-three), [Four](../streets/index.md#street-four), [Five](../streets/index.md#street-five), [Bank Row](../streets/bank-row.md), [Six](../streets/index.md#street-six), [the Strip](../streets/the-strip.md), [Seven](../streets/index.md#street-seven), [Nine](../streets/index.md#street-nine), [Eight](../streets/index.md#street-eight), [Bingo Avenue](../streets/bingo-avenue.md), [Ten](../streets/index.md#street-ten) and [the Plaza](../streets/the-plaza.md).
