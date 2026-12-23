# Cat

[Gameplay](../index.md) › [Units](index.md) › [Enemies](enemies.md)

![A smug orange tabby with a bell on its collar](../../../assets/graphics/sprites/cat/hop-crouched.png)

A smug orange tabby with a bell on its collar. It got out, and it blames you. See the [sprites](../../../assets/graphics/sprites/cat/). The rules live in [cat.ts](../../../src/units/enemies/cat.ts).

## Health

Very low. The exact value is `health` in the file above, with `RUN_SPEED` and `CAUGHT_POINTS`.

## How it moves and decides

It runs at you, quicker than the bulldog, and from close by leaps at your face. If it lands there it stays: for about three seconds it clings, rakes you with both paws and screeches, and nothing you press gets it off. Nobody else can hit you while it is there. Then it drops off, bounces away two hops and comes again. A leg already out when it leaps, the spinning kick or the flying one, meets it in the air: it is knocked away and never reaches your face. That is a blow like any other, so it forfeits what catching the cat pays. Its [lady](cat-lady.md) is always a few steps behind it.

## Attacks

| Attack  | Reach              | What it costs you                |
| ------- | ------------------ | -------------------------------- |
| Scratch | Close, face height | A tooth, and three seconds blind |

## What your moves do

The cat is nobody to hit. A blow on it scores nothing and forfeits what catching it pays. Most blows pass over it while it runs. It cannot be lifted, and kicked dirt goes over its head.

The [low grab](player.md) catches it. A caught cat pays 1000, if neither it nor its lady has been hit, and goes home with a **GOOD KITTY!**; the lady follows. If the cat runs into its lady after it has had a go at you, she catches it herself and carries it home, and you get only her thanks.

## Leaving and dying

Caught, it walks off. Out of fangs, it lies still and disappears. It also gives up after a while, or when the street calls time.

## Face, sounds and words

It has its own face on the panel. It yowls as it leaps and screeches on your face. It says nothing.

## Where

[Four](../streets/index.md#street-four) and [Bingo Avenue](../streets/bingo-avenue.md), with the cat lady.
