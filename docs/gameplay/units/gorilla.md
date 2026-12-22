# Gorilla

[Gameplay](../index.md) › [Units](index.md) › [Enemies](enemies.md)

![A big dark gorilla](../../../assets/graphics/sprites/gorilla/walk-knuckles-down.png)

A hulking ape that walks on its knuckles. See the [sprites](../../../assets/graphics/sprites/gorilla/). The rules live in [gorilla.ts](../../../src/units/enemies/gorilla.ts).

## Health

Medium. The exact values are `health` and `timeoutMilliseconds` in the file above, and its ranges are `ARMS_RANGE`, `LEAP_RANGE` and `THROW_RANGE`, with `THROW_PERCENT` for how often it throws again.

## How it moves and decides

It walks at about your pace. A plain gorilla walks up and swings. A patrolling one, on streets [Seven](../streets/index.md#street-seven) and [Nine](../streets/index.md#street-nine), jumps and lands hard enough to shake the street, leaps at you when close, and then keeps after you. It also jumps and throws a [banana](banana.md) as it comes in. It, and the gorilla that opens Street Nine, stop to throw the first time they have you some way off, then now and then.

## Attacks

| Attack                                                                                                                   | Reach                           | What it costs you   |
| ------------------------------------------------------------------------------------------------------------------------ | ------------------------------- | ------------------- |
| Arm swings, a few in a row                                                                                               | Close                           | A big bite of teeth |
| [Banana](banana.md) (streets [Seven](../streets/index.md#street-seven) and [Nine](../streets/index.md#street-nine) only) | Across a good stretch of street | A couple of teeth   |

The gorillas of streets [Two](../streets/index.md#street-two) and [Four](../streets/index.md#street-four) never throw.

## What your moves do

| Your move (streets where you meet)                                                                                                                                            | What happens                                                              |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Grab and swing ([Two](../streets/index.md#street-two), [Seven](../streets/index.md#street-seven))                                                                             | Swings to and fro while you hold, then flies off; the throw hurts most    |
| Knee drive ([Two](../streets/index.md#street-two), [Seven](../streets/index.md#street-seven))                                                                                 | Is held while your knee drains teeth round by round                       |
| Overhead lift and throw ([Four](../streets/index.md#street-four), [Nine](../streets/index.md#street-nine))                                                                    | Goes overhead into a fight cloud that drains teeth, then gets thrown      |
| Dust kick (the Strip)                                                                                                                                                         | Nothing: dirt in the eyes does not bother it                              |
| Two-handed punch ([Four](../streets/index.md#street-four), [Nine](../streets/index.md#street-nine))                                                                           | Is sent sliding a long way                                                |
| Spinning kick ([Two](../streets/index.md#street-two), [Four](../streets/index.md#street-four))                                                                                | Is knocked skidding                                                       |
| Low grab ([Two](../streets/index.md#street-two), [Four](../streets/index.md#street-four), [Seven](../streets/index.md#street-seven), [Nine](../streets/index.md#street-nine)) | Is shoved to the floor and stays there while you hold, with no teeth lost |

## Leaving and dying

Out of fangs, it lies still and disappears. After a minute or more, or when the street calls time, it walks off to the left.

## Face, sounds and words

Its portrait is its own. You hear a thud when it lands. Small talk: "ook", "grr", "huh", "ha", "ugh".

## Where you meet them

Streets [Two](../streets/index.md#street-two), [Four](../streets/index.md#street-four), [Seven](../streets/index.md#street-seven) and [Nine](../streets/index.md#street-nine).
