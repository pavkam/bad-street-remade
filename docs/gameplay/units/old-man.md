# Old man

[Gameplay](../index.md) › [Units](index.md) › [Enemies](enemies.md)

![An old man in a flat cap and a green overcoat, leaning on a cane](../../../assets/graphics/sprites/old-man/walk-long-stride.png)

He is out for his walk and the street is in his way. He wears a flat cap, round glasses, a white moustache and an old green overcoat, and leans on a walking cane. See the [sprites](../../../assets/graphics/sprites/old-man/). The rules live in [old-man.ts](../../../src/units/enemies/old-man.ts).

## Health

Low. The exact value is `health` in the file above, with his habits in `STROLL_SPEED`, `FIGHT_NEAR`, `CROSS_STRIDES` and `CANE_SWINGS`.

## How he moves and decides

He strolls across the street at half Granny's pace and minds his own business. He is not after you, and he is nobody to hit. Leave him alone and he walks past; when his walk is over and you never laid a hand on him, you score 500.

He does not like the look of you all the same. When you walk close to him he may stop, shout **DAMN KIDS!** and raise his cane. Step away while it is up and nothing happens; stay where you are and it will probably come down on you, once. That costs you a tooth and nothing else: he walks on, and the 500 is still yours.

A fight near him changes that. If you land a blow or lose teeth within his hearing, or lay a hand on him, he gets cross: he comes at you at Granny's pace and swings his cane from close by. The first blow comes with the same shout. Three blows make his point and he strolls on. A new fight sets him off again.

## Attacks

| Attack | Reach | What it costs                                               |
| ------ | ----- | ----------------------------------------------------------- |
| Cane   | Close | A tooth, to you and to anybody else standing in front of it |

The cane does not take sides. A thug between you and him gets it too.

## What your moves do

Every attack that works on [Granny](granny.md) works on him the same way, except the dust kick: he does not so much as blink. None of them scores: a blow on him earns nothing, loses you the 500 and brings out the cane. Let go of him after a knee drive and the cane is already coming down.

## Leaving and dying

Out of fangs, he lies still and disappears. After twenty seconds or so, or when the street calls time, he walks off to the left.

## Face, sounds and words

He has his own face on the panel. His cane whooshes and knocks. Small talk: "hmph", "meh", "wha", "rude", "oi", "ha".

## Where

In the order of the route: [Two](../streets/index.md#street-two), [Nine](../streets/index.md#street-nine) and [Bingo Avenue](../streets/bingo-avenue.md).
