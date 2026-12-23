# Bulldog

[Gameplay](../index.md) › [Units](index.md) › [Enemies](enemies.md)

![A stocky tan bulldog](../../../assets/graphics/sprites/bulldog/hop-crouched.png)

Short legs, long jaw, the house mascot having a bad day. See the [sprites](../../../assets/graphics/sprites/bulldog/). The rules live in [bulldog.ts](../../../src/units/enemies/bulldog.ts).

## Health

Medium. The exact values are `health` and `timeoutMilliseconds` in the file above, and how often it barks follows from `SKIP_BARK_PERCENT`.

## How it moves and decides

It bounds in from the left, faster than you walk, and leaps once in range. Now and then it stops after a leap to bark and turn on the spot.

## Attacks

| Attack       | Reach                     | What it costs you   |
| ------------ | ------------------------- | ------------------- |
| Leaping bite | A step or two, in mid-air | A big bite of teeth |

Barking does no harm.

## What your moves do

It is low to the ground, so while it is trotting your upright blows pass over it. Use Down and Attack, or catch it in mid-leap.

| Your move          | What happens                                                                                    |
| ------------------ | ----------------------------------------------------------------------------------------------- |
| Low grab           | Reaches it on the ground: it loses teeth, is sent away for good, and you get a NICE DOG! bubble |
| Piledriver         | Never works                                                                                     |
| Dust kick          | Goes over its head, even in the air                                                             |
| Every other attack | Misses it on the ground; a blow that catches it in the air can land                             |

## Leaving and dying

Out of fangs, it lies still and disappears. After about half a minute, or when the street calls time, it goes off to the left.

## Face, sounds and words

When nobody else has a portrait, its face stands in the panel, panting. It barks. Its claws scratch and its paws patter as it trots, and it grunts as it leaps, so a listener knows it is about. Small talk: "woof", "grr", "???", "ow".

## Where you meet them

In the order of the route: [One](../streets/index.md#street-one), [Three](../streets/index.md#street-three), [Four](../streets/index.md#street-four), [Five](../streets/index.md#street-five), [Six](../streets/index.md#street-six), [Seven](../streets/index.md#street-seven), [Nine](../streets/index.md#street-nine), [Eight](../streets/index.md#street-eight) and [Bingo Avenue](../streets/bingo-avenue.md).
