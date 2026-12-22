# Cat

[Gameplay](../index.md) › [Units](index.md) › [Enemies](enemies.md)

![A ginger animal, crouched](../../../assets/graphics/sprites/cat/hop-crouched.png)

It got out, and it blames you. See the [sprites](../../../assets/graphics/sprites/cat/). The rules live in [cat.ts](../../../src/units/enemies/cat.ts).

Its pictures are stand-ins for now: the [Bulldog](bulldog.md)'s drawings in ginger, until a cat is drawn.

## Health

Very low. The exact value is `health` in the file above, with `RUN_SPEED` and `CAUGHT_POINTS`.

## How it moves and decides

It runs at you, quicker than the bulldog, and from close by leaps at your face. Then it bounces away two hops and comes again. Its [lady](cat-lady.md) is always a few steps behind it.

## Attacks

| Attack  | Reach              | What it costs you |
| ------- | ------------------ | ----------------- |
| Scratch | Close, face height | A tooth           |

## What your moves do

The cat is nobody to hit. A blow on it scores nothing and forfeits what catching it pays. It cannot be lifted.

The [low grab](player.md) catches it. A caught cat pays 1000, if neither it nor its lady has been hit, and goes home; the lady follows.

## Leaving and dying

Caught, it walks off. Out of fangs, it lies still and disappears. It also gives up after a while, or when the street calls time.

## Face, sounds and words

It has its own face on the panel (a stand-in too). Its leap borrows the bulldog's bark until it has a yowl of its own. It says nothing.

## Where

[Bingo Avenue](../streets/index.md), with the cat lady.
