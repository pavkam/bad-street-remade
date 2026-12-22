# Granny

[Gameplay](../index.md) › [Units](index.md) › [Enemies](enemies.md)

![A granny in a red polka-dot dress](../../../assets/graphics/sprites/granny/walk-long-stride.png)

A spotted dress, a bun and a handbag with a grudge. See the [sprites](../../../assets/graphics/sprites/granny/). The rules live in [granny.ts](../../../src/units/enemies/granny.ts).

## Health

Low; a bit more if she comes from the right. The exact values are `health` and `timeoutMilliseconds` in the file above, with her habits in `PURSE_THROW_CHANCE_PERCENT`, `SHOW_OFF_PERCENT` and `PATROL_LAPS`.

## How she moves and decides

She patrols at about your own walking pace, turning to face you. Every so often she checks whether to throw her purse. The more you have hit grannies during a game, the likelier that gets: until you have hit a granny in this game, none of them throws. The last granny to start a patrol sets the odds for all of them, and each throw uses some of that grudge up. The progress carries from street to street and a new game clears it. A **BRUTE!** bubble means it just grew.

Very rarely she shows off instead: a **!** by you, a purse shaken faster and faster and, if there is room overhead, a short flight. However fast she swings it, the purse is drawn no more often than once a turn, so it whirls and does not flash.

## Attacks

She never swings at you up close. Her one attack is the [thrown purse](granny-purse.md), which crosses the street straight ahead. If another thrown thing or weapon is in play, the throw fails.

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

Out of fangs, she lies still and disappears. After a quarter of a minute or so, or when the street calls time, she walks off to the left.

## Face, sounds and words

Her own portrait shows in the panel. Every swing of her purse jingles, whether she is winding up to throw it or showing it off, and the thrown purse whistles. Small talk: "hmph", "rude", "wha", "ow", "lol". Her own BRUTE! and ! bubbles are [described here](speech-bubbles.md).

## Where you meet them

Streets [One](../streets/index.md#street-one), [Two](../streets/index.md#street-two), [Three](../streets/index.md#street-three), [Four](../streets/index.md#street-four), [Five](../streets/index.md#street-five), [Six](../streets/index.md#street-six), [Seven](../streets/index.md#street-seven), [Eight](../streets/index.md#street-eight), [Nine](../streets/index.md#street-nine) and [Ten](../streets/index.md#street-ten).
