# Pimp

[Gameplay](../index.md) › [Units](index.md) › [Enemies](enemies.md)

![A man in a purple suit](../../../assets/graphics/sprites/pimp/walk-long-stride.png)

He owns the pavement outside the clubs, or says he does. See the [sprites](../../../assets/graphics/sprites/pimp/). The rules live in [pimp.ts](../../../src/units/enemies/pimp.ts).

He is a short, fat man, 66 rows high to the plume of his hat where a Thug stands 82, and he waddles.

## Health

High. The exact value is `health` in the file above, with his distances in `POKE_FROM`, `BACKHAND_FROM` and `THROW_FROM`.

## How he moves and decides

He adjusts his coat, then walks at you at a thug's pace and stops where his cane reaches and your fists do not. Each stride he looks where you are and picks what reaches: the cane from a few steps away, the back of his hand up close, and from farther off sometimes his [hat](pimp-hat.md). After a blow he takes a stride back.

## Attacks

| Attack   | Reach                  | What it costs you |
| -------- | ---------------------- | ----------------- |
| Cane     | Longer than your punch | A tooth           |
| Backhand | Close                  | A couple of teeth |
| Hat      | Across the way         | A tooth           |

## What your moves do

Every attack that works on a [thug](thug.md) works on him the same way.

## Leaving and dying

Out of fangs, he lies still and disappears, and his [girls](street-girl.md) walk out on him. He has no time limit of his own, but the street can call time and then he walks off.

## Face, sounds and words

He has his own face on the panel. His cane knocks like the Old man's, the back of his hand sounds like the thug's slash, and his hat whirrs as it flies. Small talk: `oi`, `ha`, `meh`.

## Where

[The Strip](../streets/index.md), where the night clubs are.
