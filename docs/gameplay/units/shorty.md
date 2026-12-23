# Shorty

[Gameplay](../index.md) › [Units](index.md) › [Enemies](enemies.md)

![A short man in a long red coat and hat](../../../assets/graphics/sprites/shorty/walk-long-stride.png)

A long coat, a low hat and pockets full of surprises. See the [sprites](../../../assets/graphics/sprites/shorty/). The rules live in [shorty.ts](../../../src/units/enemies/shorty.ts).

## Health

He cannot be beaten: nothing you do hurts him. The exact values are `health` and `timeoutMilliseconds` in the file above, with his habits in `SKIP_BOMB_PERCENT` and `NEAR_RANGE`.

## How he moves and decides

He potters about, pausing now and then. When he reaches the middle of the screen he opens his coat. Get close to him while he is still near an edge and he runs away instead, then comes back to his patrol.

## What he drops

About three times in four he leaves a [bomb](bomb.md), otherwise a [heart](flying-heart.md). He drops nothing if something else already occupies the [one shared place](objects.md) for thrown things. He then runs off the screen. If his time (a few seconds) runs out before he opens up, he leaves without dropping anything.

## Attacks

None of his own. The bomb is the danger.

## What your moves do

Nothing. Blows pass through him.

## Leaving and dying

He runs off the edge of the screen.

## Face, sounds and words

His portrait is a hat. You hear his coat flap open, just before he drops something. Small talk: "oi", "eek", "ha".

## Where you meet them

In the order of the route: [Two](../streets/index.md#street-two), [Three](../streets/index.md#street-three), [Four](../streets/index.md#street-four), [Five](../streets/index.md#street-five), [Bank Row](../streets/bank-row.md), [Seven](../streets/index.md#street-seven), [Nine](../streets/index.md#street-nine), [Eight](../streets/index.md#street-eight), [Bingo Avenue](../streets/bingo-avenue.md) and [Ten](../streets/index.md#street-ten).
