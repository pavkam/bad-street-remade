# Basketball

[Gameplay](../index.md) › [Units](index.md) › [Weapons and pickups](objects.md)

![A basketball in flight](../../../assets/graphics/sprites/dribbler/thrown-basketball.png)

Orange, spinning, seams turning. See the [sprites](../../../assets/graphics/sprites/dribbler/). The rules live in [basketball.ts](../../../src/units/projectiles/basketball.ts).

## Flight

The [Dribbler](dribbler.md) throws it. It flies very fast and drops as it goes, at a rate picked for each throw. It leaves when it hits you. One that reaches the street rolls on along it until it is out of the picture. It can still catch you low down just after it lands, but once it is rolling it is spent. You cannot hit it. It can outlast its thrower and delay a [street clear](../streets/checkpoints.md#clearing-a-street).

## Damage

A heavy hit. You hear it leave his hand.

## Where

In the order of the route: [Five](../streets/index.md#street-five), [the Strip](../streets/index.md#bank-row-the-strip-bingo-avenue-and-the-plaza), [Ten](../streets/index.md#street-ten) and [the Plaza](../streets/index.md#bank-row-the-strip-bingo-avenue-and-the-plaza).
