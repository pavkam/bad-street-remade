# Old man

[Gameplay](../index.md) › [Units](index.md) › [Enemies](enemies.md)

![An old man in a green coat](../../../assets/graphics/sprites/old-man/walk-long-stride.png)

He is out for his walk and the street is in his way. See the [sprites](../../../assets/graphics/sprites/old-man/). The rules live in [old-man.ts](../../../src/units/enemies/old-man.ts).

His pictures are stand-ins for now: [Granny](granny.md)'s drawings in a green coat, until his own are drawn.

## Health

Low. The exact value is `health` in the file above, with his habits in `STROLL_SPEED`, `FIGHT_NEAR`, `CROSS_STRIDES` and `CANE_SWINGS`.

## How he moves and decides

He strolls across the street at half Granny's pace and minds his own business. He is not after you, and he is nobody to hit. Leave him alone and he walks past; when his walk is over and you never laid a hand on him, you score 500.

A fight near him changes that. If you land a blow or lose teeth within his hearing, or lay a hand on him, he gets cross: he comes at you at Granny's pace and swings his cane from close by. Three blows make his point and he strolls on. A new fight sets him off again.

## Attacks

| Attack | Reach | What it costs                                               |
| ------ | ----- | ----------------------------------------------------------- |
| Cane   | Close | A tooth, to you and to anybody else standing in front of it |

The cane does not take sides. A thug between you and him gets it too.

## What your moves do

Every attack that works on [Granny](granny.md) works on him the same way, but none of them scores: a blow on him earns nothing, loses you the 500 and brings out the cane. Let go of him after a knee drive and the cane is already coming down.

## Leaving and dying

Out of fangs, he lies still and disappears. After twenty seconds or so, or when the street calls time, he walks off to the left.

## Face, sounds and words

He has his own face on the panel (a stand-in too). His cane makes the sound of Granny's purse until it has its own. Small talk: `hmph`, `meh`, `wha`, `rude`, `oi`.

## Where

[Bingo Avenue](../streets/index.md).
