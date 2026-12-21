# Bruiser

[Gameplay](../index.md) › [Units](index.md) › [Enemies](enemies.md)

![A huge man in a blue check shirt](../../../assets/graphics/sprites/bruiser/walk-long-stride.png)

Blue checks, small head, enormous belly. The belly is the weapon. See the [sprites](../../../assets/graphics/sprites/bruiser/). The rules live in [bruiser.ts](../../../src/units/enemies/bruiser.ts).

## Health

Medium. The exact values are `health` and `timeoutMilliseconds` in the file above.

## How he moves and decides

He walks at you faster than you walk and, once in range, winds up and charges, bumping with his belly a few times, then backs off and starts again. A two-handed punch, low grab, jumping kick or spinning kick can make him retreat before it lands.

## Attacks

| Attack     | Reach | What it costs you                                               |
| ---------- | ----- | --------------------------------------------------------------- |
| Belly bump | Close | Half your teeth, and you're flat on your back for a few seconds |

## What your moves do

| Your move (streets where you meet)                                                                                                                                                                                     | What happens                                                              |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Grab and swing ([Seven](../streets/index.md#street-seven))                                                                                                                                                             | Swings to and fro while you hold, then flies off; the throw hurts most    |
| Knee drive ([Seven](../streets/index.md#street-seven))                                                                                                                                                                 | Is held and kneed, but he can still knock you flat                        |
| Overhead lift and throw ([Four](../streets/index.md#street-four), [Nine](../streets/index.md#street-nine))                                                                                                             | Too heavy: you collapse under him and lose a tooth, and he shakes free    |
| Two-handed punch ([Four](../streets/index.md#street-four), [Nine](../streets/index.md#street-nine))                                                                                                                    | Is sent sliding a long way                                                |
| Jumping kick ([Five](../streets/index.md#street-five), [Ten](../streets/index.md#street-ten))                                                                                                                          | Loses a little and skids                                                  |
| Body slam ([Five](../streets/index.md#street-five), [Ten](../streets/index.md#street-ten))                                                                                                                             | Too heavy: you collapse under him and lose a tooth                        |
| Spinning kick ([Four](../streets/index.md#street-four), [Five](../streets/index.md#street-five))                                                                                                                       | Is knocked skidding                                                       |
| Low grab ([Four](../streets/index.md#street-four), [Five](../streets/index.md#street-five), [Seven](../streets/index.md#street-seven), [Nine](../streets/index.md#street-nine), [Ten](../streets/index.md#street-ten)) | Is shoved to the floor and stays there while you hold, with no teeth lost |

## Leaving and dying

Out of fangs, he lies still and disappears. He has no time limit of his own, but the street can call time and then he walks off.

## Face, sounds and words

His portrait is his own and he makes no sound of his own. Small talk: "grr", "oi", "hmph", "ha", "ugh", "huh".

## Where you meet them

Streets [Four](../streets/index.md#street-four), [Five](../streets/index.md#street-five), [Seven](../streets/index.md#street-seven), [Nine](../streets/index.md#street-nine) and [Ten](../streets/index.md#street-ten).
