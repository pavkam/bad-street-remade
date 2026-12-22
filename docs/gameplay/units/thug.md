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
- **A rush** closes fast, strikes from both sides and backs off.
- **A slow or repeated approach** runs through the whole knife routine. Some end with crossing slashes, out and back.

## Attacks

| Attack              | Reach                            | What it costs you      |
| ------------------- | -------------------------------- | ---------------------- |
| Thrust, high or low | A bit past arm's length          | One or two teeth       |
| Overhead swing      | Longest, high up                 | One or two teeth       |
| Crossing slashes    | Out in front, then back past you | One or two teeth a cut |

The knife is a [shared-space attack](objects.md#attacks-that-stay-with-the-fighter), and it vanishes if he changes moves. A [standing jump](player.md#moving) usually makes him flinch, after which he carries on.

## What your moves do

| Your move (streets where you meet)                                                                                                                                                                                                                                                                                                                                                                                                | What happens                                                              |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Punching combination ([One](../streets/index.md#street-one), [Six](../streets/index.md#street-six))                                                                                                                                                                                                                                                                                                                               | Staggers back a few steps                                                 |
| Headbutt ([One](../streets/index.md#street-one), [Six](../streets/index.md#street-six))                                                                                                                                                                                                                                                                                                                                           | Is caught, butted and skids away                                          |
| Grab and swing ([Two](../streets/index.md#street-two), [Seven](../streets/index.md#street-seven))                                                                                                                                                                                                                                                                                                                                 | Swings to and fro while you hold, then flies off; the throw hurts most    |
| Knee drive ([Two](../streets/index.md#street-two), [Seven](../streets/index.md#street-seven))                                                                                                                                                                                                                                                                                                                                     | Is held while your knee drains teeth round by round                       |
| Rising low blow ([Three](../streets/index.md#street-three), [Eight](../streets/index.md#street-eight))                                                                                                                                                                                                                                                                                                                            | Is knocked skidding                                                       |
| Turning knee ([Three](../streets/index.md#street-three), [Eight](../streets/index.md#street-eight))                                                                                                                                                                                                                                                                                                                               | Is flung up and over                                                      |
| Overhead lift and throw ([Four](../streets/index.md#street-four), [Nine](../streets/index.md#street-nine))                                                                                                                                                                                                                                                                                                                        | Goes overhead into a fight cloud that drains teeth, then gets thrown      |
| Two-handed punch ([Four](../streets/index.md#street-four), [Nine](../streets/index.md#street-nine))                                                                                                                                                                                                                                                                                                                               | Is sent sliding a long way                                                |
| Jumping kick ([Five](../streets/index.md#street-five), [Ten](../streets/index.md#street-ten))                                                                                                                                                                                                                                                                                                                                     | Loses a little and skids                                                  |
| Body slam ([Five](../streets/index.md#street-five), [Ten](../streets/index.md#street-ten))                                                                                                                                                                                                                                                                                                                                        | Is hoisted, dropped on the head and stays down a while                    |
| Spinning kick ([One](../streets/index.md#street-one), [Two](../streets/index.md#street-two), [Three](../streets/index.md#street-three), [Four](../streets/index.md#street-four), [Five](../streets/index.md#street-five))                                                                                                                                                                                                         | Is knocked skidding                                                       |
| Low grab ([One](../streets/index.md#street-one), [Two](../streets/index.md#street-two), [Three](../streets/index.md#street-three), [Four](../streets/index.md#street-four), [Five](../streets/index.md#street-five), [Six](../streets/index.md#street-six), [Seven](../streets/index.md#street-seven), [Eight](../streets/index.md#street-eight), [Nine](../streets/index.md#street-nine), [Ten](../streets/index.md#street-ten)) | Is shoved to the floor and stays there while you hold, with no teeth lost |

## Leaving and dying

Run him out of fangs and he lies still for a moment, then disappears. If he stays about half a minute, or the street calls time, he walks off to the left.

## Face, sounds and words

His portrait in the status panel is his own. You hear a knife swish for thrusts and a heavier one for swings and slashes. He may say "oi", "meh", "hmph", "ha", "wha", "huh", "yikes", "ow", "lol" or "bruh".

## Where you meet them

Streets [One](../streets/index.md#street-one), [Two](../streets/index.md#street-two), [Three](../streets/index.md#street-three), [Four](../streets/index.md#street-four), [Five](../streets/index.md#street-five), [Six](../streets/index.md#street-six), [Seven](../streets/index.md#street-seven), [Eight](../streets/index.md#street-eight), [Nine](../streets/index.md#street-nine) and [Ten](../streets/index.md#street-ten).
