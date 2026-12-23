# Cat lady

[Gameplay](../index.md) › [Units](index.md) › [Enemies](enemies.md)

![A lady in a purple dressing gown and curlers, with a tin of cat food](../../../assets/graphics/sprites/cat-lady/walk-long-stride.png)

She wants her [cat](cat.md) back and has no time for anything else. She wears a purple dressing gown, pink slippers and a head full of curlers, and carries a tin of cat food. See the [sprites](../../../assets/graphics/sprites/cat-lady/). The rules live in [cat-lady.ts](../../../src/units/enemies/cat-lady.ts).

## Health

Low. The exact value is `health` in the file above, with `CHASE_SPEED`, `GRAB_FROM` and `LEFT_IN_PEACE_POINTS`.

## How she moves and decides

She comes on calling **HERE KITTY!** and trots after the cat wherever it goes. Within arm's reach she grabs for it, and the cat is never where her hands close. Once the cat has had a go at you, though, it only has to run right into her: then she has it, hugs it and carries it home. She does not attack anybody.

## Attacks

None.

## What your moves do

She is nobody to hit. Every attack that works on [Granny](granny.md) works on her except the dust kick, which she does not notice. None of them scores, and a blow or a shove to the floor forfeits her thanks.

## Leaving and dying

Once the cat is caught or gone she goes home, off to the left. She walks on far enough to be seen first, also on a street without a cat. If neither she nor the cat was hit on this street, she pays 500 as she leaves. Out of fangs, she lies still and disappears.

## Face, sounds and words

She has her own face on the panel. She calls her cat with a quick pss, pss, pss as **HERE KITTY!** goes up. Small talk: "oi", "wha", "yikes", "rude".

## Where

[Four](../streets/index.md#street-four) and [Bingo Avenue](../streets/bingo-avenue.md), behind her cat.
