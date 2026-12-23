# Pimp

[Gameplay](../index.md) › [Units](index.md) › [Enemies](enemies.md)

![A man in a purple suit](../../../assets/graphics/sprites/pimp/walk-long-stride.png)

He owns the pavement outside the clubs, or says he does. See the [sprites](../../../assets/graphics/sprites/pimp/). The rules live in [pimp.ts](../../../src/units/enemies/pimp.ts).

He is a short, fat man, 66 rows high to the plume of his hat where a Thug stands 82, and he waddles.

## Health

High. The exact value is `health` in the file above, with his distances in `POKE_FROM`, `BACKHAND_FROM`, and his calling in `CALL_PERCENT`, `MOST_GIRLS` and `CALL_REST_STRIDES`.

## How he moves and decides

He adjusts his coat, then walks at you at a thug's pace and stops where his cane reaches and your fists do not. Each stride he looks where you are and picks what reaches: the cane from a few steps away and the back of his hand up close. After a blow he takes a stride back.

His big number is his [girls](street-girl.md). Whenever you are beyond the back of his hand, he is in full view and the street has room for her, he may stop, whistle and shout a name in a pink heart of a bubble (**CANDY!**, **KARMA!**, **BAMBI!** or **ROXY!**), and a moment later a girl walks on from one edge of the street or the other. He never shouts for a girl who cannot come. A street holds two fighters besides you, so he has one girl beside him at a time, or none while somebody else is about; but whenever there is room, and after a few strides' rest, he calls the next. For as long as he is standing he goes on calling. Put him down first.

## Attacks

| Attack   | Reach                  | What it costs you |
| -------- | ---------------------- | ----------------- |
| Cane     | Longer than your punch | A tooth           |
| Backhand | Close                  | A couple of teeth |
| Girls    | Anywhere but close     | One more girl     |

## What your moves do

Every attack that works on a [thug](thug.md) works on him the same way.

## Leaving and dying

Out of fangs, he lies still and disappears, and his [girls](street-girl.md) walk out on him. He has no time limit of his own, but the street can call time and then he walks off.

## Face, sounds and words

He has his own face on the panel. His cane knocks like the Old man's, the back of his hand sounds like the thug's slash, and he whistles through two fingers when he calls a girl. Small talk: `oi`, `ha`, `meh`.

## Where

He first appears on the Strip, where the night clubs are. In the order of the route: [the Strip](../streets/index.md#bank-row-the-strip-bingo-avenue-and-the-plaza), [Seven](../streets/index.md#street-seven), [Ten](../streets/index.md#street-ten) and [the Plaza](../streets/index.md#bank-row-the-strip-bingo-avenue-and-the-plaza).
