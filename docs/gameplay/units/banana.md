# Banana

[Gameplay](../index.md) › [Units](index.md) › [Weapons and pickups](objects.md)

![A spinning banana](../../../assets/graphics/sprites/gorilla/thrown-banana.png)

A yellow crescent, turning end over end. See the [sprites](../../../assets/graphics/sprites/gorilla/). The rules live in [banana.ts](../../../src/units/projectiles/banana.ts).

## Flight

A [gorilla](gorilla.md) throws it from the top of a jump. It tumbles forward slowly enough to see coming and sinks as it goes, at a rate that differs from throw to throw. It hits a player a few steps out and passes over one standing right under the throw. You cannot hit it.

## Damage

A couple of teeth. No sound of its own; the gorilla's landing thuds.

How fast it sinks is `BANANA_DROPS` in the file above.

## Where

Streets [Seven](../streets/index.md#street-seven) and [Nine](../streets/index.md#street-nine) only.
