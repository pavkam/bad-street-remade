# Cat lady

[Gameplay](../index.md) › [Units](index.md) › [Enemies](enemies.md)

![An old lady in purple](../../../assets/graphics/sprites/cat-lady/walk-long-stride.png)

She wants her [cat](cat.md) back and has no time for anything else. See the [sprites](../../../assets/graphics/sprites/cat-lady/). The rules live in [cat-lady.ts](../../../src/units/enemies/cat-lady.ts).

Her pictures are stand-ins for now: [Granny](granny.md)'s drawings in purple, until her own are drawn.

## Health

Low. The exact value is `health` in the file above, with `CHASE_SPEED`, `GRAB_FROM` and `LEFT_IN_PEACE_POINTS`.

## How she moves and decides

She trots after the cat wherever it goes. Within arm's reach she grabs for it, and the cat is never where her hands close. She does not attack anybody.

## Attacks

None.

## What your moves do

She is nobody to hit. Every attack that works on Granny works on her, but none scores, and a blow or a shove to the floor forfeits her thanks.

## Leaving and dying

Once the cat is caught or gone she goes home, off to the left. If neither she nor the cat was hit, she pays 500 as she leaves. Out of fangs, she lies still and disappears.

## Face, sounds and words

She has her own face on the panel (a stand-in too). Small talk: `oi`, `wha`, `yikes`, `rude`.

## Where

[Bingo Avenue](../streets/index.md), after the checkpoint.
