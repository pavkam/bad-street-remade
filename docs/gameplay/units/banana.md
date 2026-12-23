# Banana

[Gameplay](../index.md) › [Units](index.md) › [Weapons and pickups](objects.md)

![A spinning banana](../../../assets/graphics/sprites/gorilla/thrown-banana.png)

A yellow crescent, turning end over end. See the [sprites](../../../assets/graphics/sprites/gorilla/). The rules live in [banana.ts](../../../src/units/projectiles/banana.ts).

## Flight

A [gorilla](gorilla.md) throws it from the top of a jump. It tumbles forward slowly enough to see coming and sinks as it goes, at a rate that differs from throw to throw. It hits a player a few steps out and passes over one standing right under the throw. One that misses slides to a stop on the street, hops and falls out of the picture. By then it is spent, and it is gone in about half a second. The gorilla throws no other while it lies there. You cannot hit it.

## Damage

A couple of teeth. You hear it whirl as the gorilla lets go.

How fast it sinks is `BANANA_DROPS` in the file above.

## Where

[The Strip](../streets/index.md#bank-row-the-strip-bingo-avenue-and-the-plaza), [Seven](../streets/index.md#street-seven) and [Nine](../streets/index.md#street-nine) only.
