# Moving and attacking

[Gameplay](../index.md) › [Units](index.md)

![The blond brawler in his fighting stance](../../../assets/graphics/sprites/player/fighting-stance.png)

A blond, bare-chested bruiser with a lot of chin. See the [sprites](../../../assets/graphics/sprites/player/). The rules live in [player.ts](../../../src/units/player.ts).

## Controls

These are the keys of a new player. You can [choose others](#choosing-your-keys).

| Key                    | In a fight                           | In a menu                              |
| ---------------------- | ------------------------------------ | -------------------------------------- |
| **Arrows**             | Walk, jump, crouch and aim an attack | Move the bar; change a setting         |
| **Enter**              | Attack                               | Select                                 |
| **Ctrl** (either side) | Attack                               | Select, when you let it go             |
| **Esc**                | Pause                                | Go back, or resume from the pause menu |
| **Backspace**          |                                      | Go back, or erase an initial           |

Click or tap a menu row to select it. Ctrl selects on release, so a browser shortcut does not pick a row, and other shortcuts with Ctrl or Command stay the browser's own. On macOS, Ctrl with an arrow switches desktops or opens Mission Control by default, so use Enter there or turn those shortcuts off. Holding a key does not repeat a menu choice.

### Choosing your keys

**Controls** on the main menu and the pause menu shows the keys as teeth in the brawler's open mouth. The gold one hits. **Left** and **Right** on the first row turn through the sets:

| Set            | Jump, left, crouch, right                    | Attack                 |
| -------------- | -------------------------------------------- | ---------------------- |
| **Arrows**     | The arrows                                   | **Enter** or **Ctrl**  |
| **Numpad**     | **8**, **4**, **2**, **6** on the number pad | **5**, in the middle   |
| **IJKLM**      | **I**, **J**, **M**, **L**                   | **K**, in the middle   |
| **WASDX**      | **W**, **A**, **X**, **D**                   | **S**, in the middle   |
| **IJKL+Ctrl**  | **I**, **J**, **K**, **L**                   | **Ctrl** (either side) |
| **WASD+Space** | **W**, **A**, **S**, **D**                   | **Space**              |

To use a key of your own, choose the move or click its tooth, then press the key. **Esc** keeps the old one. The result is called **My keys** and stays beside the sets. A key that already has a move changes places with the one you replace. Ctrl and Shift count on either side.

- The choice is used at once and stays in your browser, also after **Quit**.
- Whatever you choose, **Enter** attacks as well, and the arrows, **Enter** and **Esc** work in every menu. Your own keys do there what they do in a fight.
- **Esc**, **Tab**, **Backspace**, **Alt**, **Command** and the function keys cannot be a move. **Enter** and **Ctrl** can only be the attack. **Ctrl** does not go with **W**, **T** or **N**: together they close or open a tab, and no page can prevent it.
- Keys go by their place on the keyboard and are named as on a QWERTY one.
- While you sign the [high scores](../scoring.md#high-scores), letters are letters. If **S** is one of your keys, click Granny's bubble to share.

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

Standing and running jumps build momentum. It fades as you move or wait. Closely spaced jumps can change a tucked jump into a higher jump, then a lower raised jump at peak momentum. Momentum fades faster from [Bank Row](../streets/bank-row.md) onward. Starting a street or restarting from a [checkpoint](../streets/checkpoints.md) clears it.

A quick tap is never lost. A tap of Left or Right turns him on the spot; hold the arrow to walk. If the fighter is in the middle of a step or finishing a move, the tap waits for him with the direction you held, for about a fifth of a second.

Opposite directions together leave the previous order in effect. Attack alone, Up and Back with Attack, and combinations the street leaves out all ask the fighter to stand ready. An action already under way can finish its current movement before accepting a new order.

## Attacks by street

Two arrows mean the same on every street: **Back and Attack** is the spinning kick and **Down and Attack** the low grab. The other two change from street to street, in the order of the [route](../streets/index.md): **Up and Attack** is the bigger blow, **Forward and Attack** the one straight ahead. The first five streets teach five pairs; after them the blows come back in new pairs, with the four later ones (slap, uppercut, ear clap, dust kick) among them.

| Street                                     | Up and Attack                                                                                 | Forward and Attack                                         |
| ------------------------------------------ | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| [One](../streets/index.md#street-one)      | Punching combination: only the opening punch can connect.                                     | Headbutt: catch the opponent, lean back and butt.          |
| [Two](../streets/index.md#street-two)      | Grab and [swing](#grab-and-swing) the opponent from side to side while held.                  | Knee drive: hold the opponent and keep driving a knee in.  |
| [Three](../streets/index.md#street-three)  | Rising low blow: rise into the air, striking low throughout.                                  | Turning knee: catch the opponent and turn through them.    |
| [Four](../streets/index.md#street-four)    | Overhead lift: keep holding to prolong the struggle, release to throw.                        | Two-handed punch: draw back and punch with both fists.     |
| [Five](../streets/index.md#street-five)    | Jumping kick: it can connect during flight.                                                   | Piledriver: lift the opponent and slam them down.          |
| [Bank Row](../streets/bank-row.md)         | Uppercut: sink low, then a fist up under the jaw. Slow to start; it throws the opponent back. | Slap: the quickest blow, and a light one.                  |
| [Six](../streets/index.md#street-six)      | Grab and swing.                                                                               | Headbutt.                                                  |
| [The Strip](../streets/the-strip.md)       | Ear clap: both palms on the opponent's ears. They stagger back a few steps.                   | Dust kick: scuff the street and send the dirt into a face. |
| [Seven](../streets/index.md#street-seven)  | Punching combination.                                                                         | Slap.                                                      |
| [Nine](../streets/index.md#street-nine)    | Uppercut.                                                                                     | Turning knee.                                              |
| [Eight](../streets/index.md#street-eight)  | Rising low blow.                                                                              | Knee drive.                                                |
| [Bingo Avenue](../streets/bingo-avenue.md) | Ear clap.                                                                                     | Two-handed punch.                                          |
| [Ten](../streets/index.md#street-ten)      | Jumping kick.                                                                                 | Piledriver.                                                |
| [The Plaza](../streets/the-plaza.md)       | Jumping kick.                                                                                 | Dust kick.                                                 |

- **Down and Attack** always reaches low for a grab, even if a sideways arrow is held. A miss goes through a short recovery. A catch can keep a fighter down until you change the order. Try it on a [bulldog](enemies.md#bulldog) or a [burning bomb](objects.md#heart-or-bomb).
- **Back and Attack** steps back, turns and extends one leg for a spinning kick, on every street. It lands on everyone who stands, so no street leaves you without an answer.
- **The dust kick** (Forward and Attack on the Strip and the Plaza) scuffs a foot along the street and sends the dirt into a face. It reaches farther than any blow, hurts nobody and leaves the opponent rubbing their eyes for a moment, open to whatever comes next. It works on each opponent once: after the first handful they keep an arm up. The [old man](old-man.md), the [cat lady](cat-lady.md) and the [cat](cat.md) do not blink at it, and the dirt flies past them to whoever is fighting. It does nothing to the [bulldog](bulldog.md), the [biker](biker.md) or the [gorilla](gorilla.md) either. The [dribbler](dribbler.md)'s face is too far up, and he answers with the ball in yours.
- **Up, Forward and Attack** also gives the jumping kick on Streets Five and Ten and on the Plaza.

## Holding an attack

Most strikes finish in a ready stance. Press Attack again, or change the direction, to strike again. Holding the button down strikes once. A sustained move checks whether you're still asking for it during the action. Swinging, kneeing and lifting can continue while you hold the command. A turn during a [hold](combat.md#holds-and-releases) can change which way the fighter faces.

## Grab and swing

On Streets Two and Six, Up and Attack catches an opponent and swings them from side to side. Both of you stay on the spot. Your fighter turns about and the opponent goes with your hands, even one you caught from behind. When you let go of the command, the throw goes to the side you end up facing. A swing begun close to either edge of your walk first steps in a little, so there is room for it.

## Picking your moment

Watch the opponent as well as your fighter. A [heavy opponent](enemies.md#bruiser) makes a lift backfire. Some opponents [shrug off](enemies.md#the-cast) a move altogether, and three are [better left alone](enemies.md#who-to-leave-alone). A [black belt](enemies.md#black-belt) can check whether you've already crouched before deciding to follow up.

## Every move

Fangs are what the blow takes from an opponent who has no answer of their own to it. Moves you hold go on taking and paying, round after round.

| Move                    | How                                       | Streets                 | Fangs                      | Points                        |
| ----------------------- | ----------------------------------------- | ----------------------- | -------------------------- | ----------------------------- |
| Walk                    | Left or Right                             | All                     |                            |                               |
| Crouch                  | Down                                      | All                     |                            |                               |
| Jump                    | Up, with Left or Right for a running jump | All                     |                            |                               |
| Low grab                | Down and Attack                           | All                     | 0                          | 0                             |
| Spinning kick           | Back and Attack                           | All                     | 2                          | 150                           |
| Punching combination    | Up and Attack                             | One, Seven              | 2                          | 150                           |
| Headbutt                | Forward and Attack                        | One, Six                | 1                          | 225                           |
| Grab and swing          | Up and Attack                             | Two, Six                | 1 a round, 3 for the throw | 25 a round, 550 for the throw |
| Knee drive              | Forward and Attack                        | Two, Eight              | 1 a round                  | 25 a round                    |
| Rising low blow         | Up and Attack                             | Three, Eight            | 2                          | 175                           |
| Turning knee            | Forward and Attack                        | Three, Nine             | 2                          | 220                           |
| Overhead lift and throw | Up and Attack                             | Four                    | 1 a round                  | 20 a round                    |
| Two-handed punch        | Forward and Attack                        | Four, Bingo Avenue      | 2                          | 350                           |
| Jumping kick            | Up and Attack, or Up, Forward and Attack  | Five, Ten, the Plaza    | 1                          | 25                            |
| Piledriver              | Forward and Attack                        | Five, Ten               | 2                          | 425                           |
| Uppercut                | Up and Attack                             | Bank Row, Nine          | 2                          | 350                           |
| Slap                    | Forward and Attack                        | Bank Row, Seven         | 1                          | 25                            |
| Ear clap                | Up and Attack                             | The Strip, Bingo Avenue | 2                          | 150                           |
| Dust kick               | Forward and Attack                        | The Strip, the Plaza    | 0                          | 10                            |

The prices are `blows` in [parameters.ts](../../../src/parameters.ts); the dirt's is `DUST_PRICE` in [knockback.ts](../../../src/units/enemies/reactions/knockback.ts).

## Health, lives and score

- Your health is a mouthful of ten teeth. Most blows take one or two, a bite, a gorilla's fist or a basketball three or four, and being knocked off your feet takes five. A [heart](flying-heart.md) restores them all, and so does a new life.
- You start with a full stock of spare lives, which is also the most you can hold. Scores in certain ranges [earn one back](../scoring.md#extra-lives).
- Beating enemies, bombs, hearts and time left on the clock all [score](../scoring.md).
- When the [clock](../streets/checkpoints.md#running-out-of-time) runs out your teeth drain.

The settings are `maxHealth`, `knockdownStamina`, `startingLives` and `maxLives` in [parameters.ts](../../../src/parameters.ts).

## Face, sounds and words

Your grinning face sits at the left of the panel, blinking and wincing when hit. The [sound list](../music/effects.md#what-you-hear-when) says what each move sounds like. You may grumble "oof", "ugh", "ow", "???", "huh", "meh", "hmph", "yikes", "zoinks", "nope", "ha" or "oi"; [when](objects.md#small-talk).
