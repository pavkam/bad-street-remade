# Black Belt

[Gameplay](../index.md) › [Units](index.md) › [Enemies](enemies.md)

![A white-haired fighter in a white gi with a black belt](../../../assets/graphics/sprites/black-belt/guard-breath.png)

White hair, white pyjamas, black belt and a very dramatic guard. See the [sprites](../../../assets/graphics/sprites/black-belt/). The rules live in [black-belt.ts](../../../src/units/enemies/black-belt.ts).

## Health

Medium. The exact values are `health` and `timeoutMilliseconds` in the file above, and how often he keeps rolling is `ROLL_INSTEAD_PERCENT`.

## How he moves and decides

He rolls about, far faster than you walk, and bumps whoever is in the way. Once close he usually stands and fires blasts from his hands (now and then he just keeps rolling). On a patrol he only presses that attack if you were not crouching with Down alone.

## Attacks

| Attack                              | Reach                       | What it costs you                         |
| ----------------------------------- | --------------------------- | ----------------------------------------- |
| Rolling bump                        | Close                       | A couple of teeth, and it spins you round |
| Diagonal and level blasts, in pairs | A short way in front of him | One or two teeth each                     |

If there is no room for a blast, he goes back to rolling.

## What your moves do

While he is rolling he is too low for any of your moves. Wait until he stands up; then the table below applies.

| Your move (streets where you meet)                                                                                                                                                                                       | What happens                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| Punching combination ([Six](../streets/index.md#street-six))                                                                                                                                                             | Nothing                                                              |
| Headbutt ([Six](../streets/index.md#street-six))                                                                                                                                                                         | Is caught, butted and skids away                                     |
| Rising low blow ([Three](../streets/index.md#street-three), [Eight](../streets/index.md#street-eight))                                                                                                                   | Is knocked skidding                                                  |
| Turning knee ([Three](../streets/index.md#street-three), [Eight](../streets/index.md#street-eight))                                                                                                                      | Is flung up and over                                                 |
| Overhead lift and throw ([Four](../streets/index.md#street-four), [Nine](../streets/index.md#street-nine))                                                                                                               | Goes overhead into a fight cloud that drains teeth, then gets thrown |
| Two-handed punch ([Four](../streets/index.md#street-four), [Nine](../streets/index.md#street-nine))                                                                                                                      | Is sent sliding a long way                                           |
| Spinning kick ([Three](../streets/index.md#street-three), [Four](../streets/index.md#street-four))                                                                                                                       | Is knocked skidding                                                  |
| Low grab ([Three](../streets/index.md#street-three), [Four](../streets/index.md#street-four), [Six](../streets/index.md#street-six), [Eight](../streets/index.md#street-eight), [Nine](../streets/index.md#street-nine)) | Nothing                                                              |

## Leaving and dying

Out of fangs, he lies still and disappears. After about a minute, or when the street calls time, he rolls off to the left.

## Face, sounds and words

His portrait is his own and he has no sound of his own. Small talk: "hmph", "meh", "ha", "wha", "yikes", "nope".

## Where you meet them

Streets [Three](../streets/index.md#street-three), [Four](../streets/index.md#street-four), [Six](../streets/index.md#street-six), [Eight](../streets/index.md#street-eight) and [Nine](../streets/index.md#street-nine).
