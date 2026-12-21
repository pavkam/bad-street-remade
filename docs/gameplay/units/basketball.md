# Basketball

[Gameplay](../index.md) › [Units](index.md) › [Weapons and pickups](objects.md)

![A basketball in flight](../../../assets/graphics/sprites/dribbler/thrown-basketball.png)

Orange, spinning, seams turning. See the [sprites](../../../assets/graphics/sprites/dribbler/). The rules live in [basketball.ts](../../../src/units/projectiles/basketball.ts).

## Flight

The [Dribbler](dribbler.md) throws it. It flies very fast and drops as it goes, at a rate picked for each throw, and can wrap from the bottom of the picture to the top. It leaves when it hits you, leaves the screen or climbs too high. You cannot hit it. It can outlast its thrower and delay a [street clear](../streets/checkpoints.md#clearing-a-street).

## Damage

A heavy hit. No sound of its own.

## Where

Streets [Five](../streets/index.md#street-five), [Ten](../streets/index.md#street-ten).
