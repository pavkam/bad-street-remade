# Bruiser

[Gameplay](../index.md) › [Units](index.md) › [Enemies](enemies.md)

![A huge man in a blue check shirt](../../../assets/graphics/sprites/bruiser/walk-long-stride.png)

Blue checks, small head, enormous belly. The belly is the weapon. See the [sprites](../../../assets/graphics/sprites/bruiser/). The rules live in [bruiser.ts](../../../src/units/enemies/bruiser.ts).

## Health

Medium. The exact value is `health` in the file above.

## How he moves and decides

He walks at you faster than you walk and, once in range, winds up and charges, bumping with his belly a few times, then backs off and starts again. A two-handed punch, low grab, jumping kick or spinning kick can make him retreat before it lands.

## Attacks

| Attack     | Reach | What it costs you                                               |
| ---------- | ----- | --------------------------------------------------------------- |
| Belly bump | Close | Half your teeth, and you're flat on your back for a few seconds |

## What your moves do

Which street gives which move is in the [attack table](player.md#attacks-by-street).

| Your move            | What happens                                                              |
| -------------------- | ------------------------------------------------------------------------- |
| Punching combination | Staggers back a few steps                                                 |
| Turning knee         | Is flung up and over                                                      |
| Two-handed punch     | Is sent sliding a long way                                                |
| Jumping kick         | Loses a little and skids                                                  |
| Piledriver           | Too heavy: you collapse under him and lose a tooth, and he shakes free    |
| Slap                 | Loses a little and skids                                                  |
| Uppercut             | Is sent sliding a long way                                                |
| Ear clap             | Staggers back a few steps                                                 |
| Dust kick            | Stops and rubs both eyes for a moment, but only the first time            |
| Spinning kick        | Is knocked skidding                                                       |
| Low grab             | Is shoved to the floor and stays there while you hold, with no teeth lost |

The overhead lift ends the same way as the piledriver: he is too heavy for either.

## Leaving and dying

Out of fangs, he lies still and disappears. He has no time limit of his own, but the street can call time and then he walks off.

## Face, sounds and words

His portrait is his own. You hear his belly bump: a thud that wobbles after. Small talk: "grr", "oi", "hmph", "ha", "ugh", "huh".

## Where you meet them

In the order of the route: [Bank Row](../streets/bank-row.md), [Seven](../streets/index.md#street-seven), [Nine](../streets/index.md#street-nine), [Bingo Avenue](../streets/bingo-avenue.md), [Ten](../streets/index.md#street-ten) and [the Plaza](../streets/the-plaza.md).
