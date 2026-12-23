# Speech bubbles

[Gameplay](../index.md) › [Units](index.md) › [Weapons and pickups](objects.md)

![A comic bubble saying OI](../../../assets/graphics/bubbles/oi.png)

Comic words over somebody's head. See the [bubble pictures](../../../assets/graphics/bubbles/). The rules live in [speech-bubble.ts](../../../src/units/props/speech-bubble.ts) and in [chatter.ts](../../../src/playfield/chatter.ts). What an enemy shouts or mutters is in its own file, beside its moves.

## The two kinds

**Scripted bubbles** belong to [Granny](granny.md) (BRUTE! and !), the [bulldog](bulldog.md) (NICE DOG!), the [old man](old-man.md) (DAMN KIDS!), the [cat lady](cat-lady.md) (HERE KITTY!), the [cat](cat.md) (GOOD KITTY!, when you catch it) and the [pimp](pimp.md) (CANDY!, KARMA!, BAMBI! or ROXY!). They take the [overhead space](../streets/encounters.md#room-on-the-street), give way to taller arrivals, drift a little and vanish, and can delay a [street clear](../streets/checkpoints.md#clearing-a-street).

**Small talk** is picture only: it changes no hit, score or timing. The [small talk rules](objects.md#small-talk) list who says what and how often. Scripted bubbles come first.

## Where

Small talk on every street, scripted bubbles wherever their owners turn up.
