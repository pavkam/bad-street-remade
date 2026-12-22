# Moving and attacking

[Gameplay](../index.md) › [Units](index.md)

![The blond brawler in his fighting stance](../../../assets/graphics/sprites/player/fighting-stance.png)

A blond, bare-chested bruiser with a lot of chin. See the [sprites](../../../assets/graphics/sprites/player/). The rules live in [player.ts](../../../src/units/player.ts).

## Controls

| Key                                    | In a fight                                            | In a menu                              |
| -------------------------------------- | ----------------------------------------------------- | -------------------------------------- |
| **Arrows**                             | Walk, jump, crouch and aim an attack                  | Move the bar; change a setting         |
| **Enter**, **Numpad 5**                | Attack                                                | Select                                 |
| **Ctrl** (either side)                 | Attack                                                | Select, when you let it go             |
| **Esc**                                | Pause                                                 | Go back, or resume from the pause menu |
| **Backspace**                          |                                                       | Go back, or erase an initial           |
| **F1** / **F2**                        | [All sound / music](../music/index.md#sound-switches) | The same                               |
| **1** / **3** / **4** (main menu only) |                                                       | Change stage / start / high scores     |
| **Ctrl+X**                             | Drop the game and return to the title                 | The same                               |

Click or tap a menu row to select it. Ctrl selects on release, so a browser shortcut does not pick a row, and other shortcuts with Ctrl or Command stay the browser's own. On macOS, Ctrl with an arrow switches desktops or opens Mission Control by default, so use Enter there or turn those shortcuts off. Holding a key does not repeat a menu choice.

## Aiming

Hold a direction with Attack to choose a move. **Forward** means the way your fighter faces. When facing left, use Left for the forward attack. Walking left or right changes your facing. Pressing the opposite direction with Attack asks for a back attack.

## Moving

| Without Attack  | What happens                                                  |
| --------------- | ------------------------------------------------------------- |
| No direction    | Stand ready.                                                  |
| Left or Right   | Walk that way. The fighter checks the controls between steps. |
| Down            | Crouch. A sideways direction with Down also crouches.         |
| Up              | Jump in place. This can startle a [thug](enemies.md#thug).    |
| Up and sideways | Jump in the chosen direction with a running start.            |

A jump has a rising tune, and the [camera follows it](../streets/scrolling.md#following-a-jump).

Standing and running jumps build momentum. It fades as you move or wait. Closely spaced jumps can change a tucked jump into a higher jump, then a lower raised jump at peak momentum. Momentum fades faster from [Street Six](../streets/index.md#street-six) onward. Starting a street or restarting from a [checkpoint](../streets/checkpoints.md) clears it.

A quick tap is never lost. A tap of Left or Right turns him on the spot; hold the arrow to walk. If the fighter is in the middle of a step or finishing a move, the tap waits for him with the direction you held, for about a fifth of a second.

Opposite directions together leave the previous order in effect. Attack alone, Up and Back with Attack, and combinations the street leaves out all ask the fighter to stand ready. An action already under way can finish its current movement before accepting a new order.

## Attacks by street

The same pairs of attacks return later in the [route](../streets/index.md). Use the street name here even when the stage counter has moved on.

| Street                                                                                  | Up and Attack                                                                                   | Forward and Attack                                          |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| [One](../streets/index.md#street-one) and [Six](../streets/index.md#street-six)         | Throw a short punching combination. Only the opening punch can connect.                         | Catch the opponent, lean back and deliver a headbutt.       |
| [Two](../streets/index.md#street-two) and [Seven](../streets/index.md#street-seven)     | Catch and [swing](#grab-and-swing) the opponent from side to side while held.                   | Hold the opponent and keep driving a knee into them.        |
| [Three](../streets/index.md#street-three) and [Eight](../streets/index.md#street-eight) | Rise into the air, striking low throughout the move.                                            | Catch the opponent and turn through them with the knee.     |
| [Four](../streets/index.md#street-four) and [Nine](../streets/index.md#street-nine)     | Lift the opponent overhead. Keep holding to prolong the struggle, then release to throw.        | Draw back and punch with both fists together.               |
| [Five](../streets/index.md#street-five) and [Ten](../streets/index.md#street-ten)       | Leap into a kick that can connect during flight.                                                | Lift the opponent and slam them down.                       |
| Bank Row                                                                                | Throw the short punching combination.                                                           | Slap with an open hand: the quickest blow, and a light one. |
| The Strip                                                                               | Open both arms and clap both palms on the opponent's ears. It stops them where they stand.      | Hold the opponent and keep driving a knee into them.        |
| Bingo Avenue                                                                            | Sink low, then bring a fist up under the jaw. It is slow to start and throws the opponent back. | Catch the opponent and turn through them with the knee.     |

- **Down and Attack** always reaches low for a grab, even if a sideways arrow is held. A miss goes through a short recovery. A catch can keep a fighter down until you change the order. Try it on a [bulldog](enemies.md#bulldog) or a [burning bomb](objects.md#heart-or-bomb).
- **Back and Attack** on Streets One through Five steps back, turns and extends one leg for a spinning kick. The later streets drop this move. On the Strip and the Plaza it scuffs a foot along the street and sends the dirt into a face: it reaches farther than any blow, hurts nobody and leaves the opponent rubbing their eyes for a moment, open to whatever comes next. It works on each opponent once: after the first handful they keep an arm up. The ones you should leave alone do not blink at it, and the dirt flies past them to whoever is fighting. The dog, the biker and things that fly are not blinded either. Nor is the gorilla, who does not so much as blink, or the dribbler, whose face is too far up: he answers with the ball in yours. Where the dirt lands you see it: a spray off the boot, and a cloud of grit round the head of whoever is rubbing it out of their eyes.
- **Up, Forward and Attack** also gives the jumping kick on Streets Five and Ten.

## Holding an attack

Most strikes finish in a ready stance. Press Attack again, or change the direction, to strike again. Holding the button down strikes once. A sustained move checks whether you're still asking for it during the action. Swinging, kneeing and lifting can continue while you hold the command. A turn during a [hold](combat.md#holds-and-releases) can change which way the fighter faces.

## Grab and swing

On Streets Two and Seven, Up and Attack catches an opponent and swings them from side to side. Both of you stay on the spot. Your fighter turns about and the opponent goes with your hands, even one you caught from behind. When you let go of the command, the throw goes to the side you end up facing. A swing begun close to the right edge of your walk first steps in a little, so there is room for it.

## Picking your moment

Watch the opponent as well as your fighter. A [heavy opponent](enemies.md#bruiser) can make a lift backfire. A [black belt](enemies.md#black-belt) can check whether you've already crouched before deciding to follow up.

## Every move

| Move                    | How                                       | Streets                                                                                                                                                                                                   |
| ----------------------- | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Walk                    | Left or Right                             | All                                                                                                                                                                                                       |
| Crouch                  | Down                                      | All                                                                                                                                                                                                       |
| Jump                    | Up, with Left or Right for a running jump | All                                                                                                                                                                                                       |
| Low grab                | Down and Attack                           | All                                                                                                                                                                                                       |
| Punching combination    | Up and Attack                             | [One](../streets/index.md#street-one), [Six](../streets/index.md#street-six)                                                                                                                              |
| Headbutt                | Forward and Attack                        | [One](../streets/index.md#street-one), [Six](../streets/index.md#street-six)                                                                                                                              |
| Grab and swing          | Up and Attack                             | [Two](../streets/index.md#street-two), [Seven](../streets/index.md#street-seven)                                                                                                                          |
| Knee drive              | Forward and Attack                        | [Two](../streets/index.md#street-two), [Seven](../streets/index.md#street-seven)                                                                                                                          |
| Rising low blow         | Up and Attack                             | [Three](../streets/index.md#street-three), [Eight](../streets/index.md#street-eight)                                                                                                                      |
| Turning knee            | Forward and Attack                        | [Three](../streets/index.md#street-three), [Eight](../streets/index.md#street-eight)                                                                                                                      |
| Overhead lift and throw | Up and Attack                             | [Four](../streets/index.md#street-four), [Nine](../streets/index.md#street-nine)                                                                                                                          |
| Two-handed punch        | Forward and Attack                        | [Four](../streets/index.md#street-four), [Nine](../streets/index.md#street-nine)                                                                                                                          |
| Jumping kick            | Up and Attack, or Up, Forward and Attack  | [Five](../streets/index.md#street-five), [Ten](../streets/index.md#street-ten)                                                                                                                            |
| Piledriver              | Forward and Attack                        | [Five](../streets/index.md#street-five), [Ten](../streets/index.md#street-ten)                                                                                                                            |
| Spinning kick           | Back and Attack                           | [One](../streets/index.md#street-one), [Two](../streets/index.md#street-two), [Three](../streets/index.md#street-three), [Four](../streets/index.md#street-four), [Five](../streets/index.md#street-five) |
| Slap                    | Forward and Attack                        | Bank Row                                                                                                                                                                                                  |
| Ear clap                | Up and Attack                             | The Strip                                                                                                                                                                                                 |
| Uppercut                | Up and Attack                             | Bingo Avenue                                                                                                                                                                                              |
| Dust kick               | Back and Attack                           | The Strip, the Plaza                                                                                                                                                                                      |

## Health, lives and score

- Your health is a mouthful of teeth. Most blows take a few; being knocked off your feet takes half. A [heart](flying-heart.md) restores them all, and so does a new life.
- You start with a full stock of spare lives, which is also the most you can hold. Scores in certain ranges [earn one back](../scoring.md#extra-lives).
- Beating enemies, bombs, hearts and time left on the clock all [score](../scoring.md).
- When the [clock](../streets/checkpoints.md#running-out-of-time) runs out your teeth drain.

The settings are `maxHealth`, `knockdownStamina`, `startingLives` and `maxLives` in [parameters.ts](../../../src/parameters.ts).

## Face, sounds and words

Your grinning face sits at the left of the panel, blinking and wincing when hit. The [sound list](../music/effects.md#what-you-hear-when) says what each move sounds like. You may grumble "oof", "ugh", "ow", "???", "huh", "meh", "hmph", "yikes", "zoinks", "nope", "ha" or "oi"; [when](objects.md#small-talk).
