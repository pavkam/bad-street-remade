# Game rules

Fight your way to the right. Walking brings the next part of the street into view and can bring more trouble with it. If the street stops moving, look for a guard. If the guard keeps getting help, deal with the guard first. At the end, the street must be clear before you can move on.

This guide describes the shipped browser game. Street names refer to the places on the route. Your stage counter starts at the selected street and advances with every clear. For example, after clearing Street Seven you play Street Nine while the panel shows Stage Eight.

- [Starting a game and taking turns](#starting-a-game-and-taking-turns)
- [Moving and attacking](#moving-and-attacking)
- [How a hit lands](#how-a-hit-lands)
- [The moving playfield](#the-moving-playfield)
- [How enemies enter and leave](#how-enemies-enter-and-leave)
- [Enemies and pickups](#enemies-and-pickups)
- [Checkpoints, deaths and clears](#checkpoints-deaths-and-clears)
- [The street route](#the-street-route)
- [Points, extra lives and high scores](#points-extra-lives-and-high-scores)
- [Music and sound effects](#music-and-sound-effects)

## Starting a game and taking turns

Click **Play** to open the game. After the splash and title, the menu offers a starting street and a player count. Press **1** to cycle through available streets, **2** to switch modes and **3** or Attack to start. At first only the opening streets are available. Reaching later streets expands the choice through Street Seven. Returning to the menu keeps your selection and the streets you've unlocked.

**Solo.** You keep playing through clears and restarts until you run out of lives. The other side of the panel can show the high-score leader.

**Two players.** Both start at the selected street and share the controls in turn. Each keeps a separate score, lives, stage, street, checkpoint and progress toward Granny's purse. Clearing a street lets you keep the turn. Losing a life passes control to the other player if they still have lives. An eliminated player gets a high-score check before the survivor continues alone.

**Demo.** Leave the menu idle and a demonstration starts on the opening street. The game chooses gestures at random, favoring some moves and holding some longer than others. An unfinished gesture can carry into the next demonstration. The demo skips the stage card and the normal player countdown. A key press or Attack can return you to the menu. If the demo runs its course or the fighter dies, it shows the score table without entering a score.

During play, **1** leaves for the menu. **Ctrl-X** stops the game. Clicking **Restart** after that resets the menu choices, unlocked streets and high scores. Losing keyboard focus releases the held controls.

## Moving and attacking

Use the arrows to move and **Enter** or **Numpad 5** for Attack. Hold a direction with Attack to choose a move. **Forward** means the way your fighter faces. When facing left, use Left for a forward strike. Walking left or right changes your facing. Pressing the opposite direction with Attack asks for a back attack.

| Without Attack  | What happens                                                  |
| --------------- | ------------------------------------------------------------- |
| No direction    | Stand ready.                                                  |
| Left or Right   | Walk that way. The fighter checks the controls between steps. |
| Down            | Crouch. A sideways direction with Down also crouches.         |
| Up              | Jump in place. This can startle a mafioso.                    |
| Up and sideways | Jump in the chosen direction with a running start.            |

Standing and running jumps build momentum. It fades as you move or wait. Closely spaced jumps can change a tucked jump into a higher jump, then a lower raised jump at peak momentum. Momentum fades faster from Street Six onward. Starting a street or restarting from a checkpoint clears it.

Opposite directions together leave the previous order in effect. Attack alone, Up and Back with Attack, and combinations the street leaves out all ask the fighter to stand ready. An action already under way can finish its current movement before accepting a new order.

### Attacks by street

The same pairs of attacks return later in the route. Read the street name here even when the stage counter has moved on.

| Street          | Up and Attack                                                                            | Forward and Attack                                      |
| --------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| One and Six     | Throw a short punching combination. Only the opening punch can connect.                  | Catch the opponent, lean back and deliver a headbutt.   |
| Two and Seven   | Catch and swing the opponent from side to side while held.                               | Hold the opponent and keep driving a knee into them.    |
| Three and Eight | Rise into the air, striking low throughout the move.                                     | Catch the opponent and turn through them with the knee. |
| Four and Nine   | Lift the opponent overhead. Keep holding to prolong the struggle, then release to throw. | Draw back and deliver a long punch.                     |
| Five and Ten    | Leap into a kick that can connect during flight.                                         | Lift the opponent and slam them down.                   |

- **Down and Attack** always reaches low for a grab, even if a sideways arrow is held. A miss goes through a short recovery. A catch can keep a fighter down until you change the order. Try it on a bulldog or a burning bomb.
- **Back and Attack** on Streets One through Five crouches back, then slides forward into a low sweep. The later streets drop this move.
- **Up, Forward and Attack** also gives the jumping kick on Streets Five and Ten.

Most strikes finish in a ready stance. Change the command to strike again. A sustained move checks whether you're still asking for it during the action. Swinging, kneeing and lifting can continue while you hold the command. A turn during a hold can change which way the fighter faces.

## How a hit lands

A strike uses the positions and poses both fighters last showed. The edge of the opponent nearest the attacker must be within reach, and the blow must overlap the vulnerable part of the pose in height. A crouch, jump or turn can put the vulnerable part of a fighter outside the blow. Simply touching another fighter does no damage. Moves such as a roll or a charge test for a hit as they travel.

Enemies attack the player. The player can strike enemies and certain objects. A strike tries the newest arrival first and stops at the first opponent in reach who can take that hit. A move with several striking poses can try again. Someone in a protected reaction can be passed over. A fighter who has no response to a particular blow also lets it pass.

A catch links the fighters. The victim lines up with the attacker, then reacts to the hold, its release or an interruption. This is why a throw can keep moving someone after the first contact. Breaking the hold by starting another action can let the victim recover without the usual finish. An overhead struggle can turn into a fight cloud. Each round in the cloud can take stamina and earn points.

Some actions alert everyone who can respond. A standing jump can make a mafioso flinch, then resume what he was doing. A low grab, sweep, jumping kick, long punch or headbutt can send a basket baller or Fatty into retreat before the blow even connects. A bomb blast can knock the player down without a direct hit from the bomb.

## The moving playfield

The old picture slides left below the fixed status panel as the new panorama comes in from the right. The player enters first. Once the view fills, the camera follows the player toward the right. The view alternates a step forward with a short pause. Getting farther ahead keeps the camera following at the same pace. Falling back far enough stops the scroll. Walking left never rewinds the panorama or undoes a wave.

As scenery moves left, everyone on the street moves left with it, including the point where a blow connected. This keeps the fighters together during a grab. At the far edge the scenery can repeat a strip of the panorama. The end gate decides where scrolling stops.

The player stays inside the play area. Enemies can turn at the edge, travel out of sight and come back facing inward, or leave for good. Beyond the visible edges, movement wraps around. A strike that would reach across that boundary misses. A fighter disappearing from view can still be active and still hold up a wave.

### What changes in a fight

- The camera checks the player's position and the encounter checks its landmarks and opponents. A fight can hold the camera still while attacks, movement, enemy timeouts and the stage clock continue.
- Each move is a sequence of poses. A pose can last, slide, turn, lift a fighter or briefly leave them invisible. A reaction can replace a move or interrupt it and let it resume where it stopped.
- The newest arrival acts first and the player acts last. Drawing goes from earlier arrivals to later ones, with the player on top. The game advances in regular steps. Skipping a picture leaves the pace of the fight unchanged.
- Hard landings, blasts and some collisions at an edge can shake the view. The scenery and fighters move together under the steady panel. A repeated push against the edge must release before it can trigger another edge shake.

The panel tracks the turn, lives, score, stage, time and stamina. The enemy bar follows the last target you hit. With no target the game looks for an eligible opponent, starting with the newest. A short gap can appear before it finds a replacement. A flying object or speech bubble can keep a street busy while the enemy bar is empty.

## How enemies enter and leave

Each street has a sequence of encounters. It can ask for an enemy from a particular side, wait for the leading edge of the view to pass a landmark, or wait for opponents to leave. Entry side can change a fighter's stamina and how long they stay. A street can send the same enemy walking, rushing, patrolling or attacking from farther away. Some fighters judge when to close in by the street's usual reach. That reach grows through the early streets and then levels off.

**Moving waves** keep offering reinforcements while the camera approaches a landmark. Staying to fight every arrival can keep the wave going. Advancing past the mark ends the repetition. Some landmarks also tell the old wave to leave. Others let stragglers join the next fight.

**Guard fights** stop the scroll until a particular condition is met. A guard may keep receiving help for as long as that kind of enemy remains. Some waits distinguish enemies by the side they entered from. If a replacement uses the same entrance, it can keep the wait going. Once the condition is met, the street can start moving with other enemies still present.

**Timeouts** give enemies a reason to leave. Some have their own countdown. A landmark can also call time on a particular group or on the whole wave. A fighter may finish a protected reaction, then walk or roll away. A timed-out motorcycle leaves immediately when it takes that action. A thrown object carries on independently. A wait for a guard ends when the matching enemies are gone, however they left.

### Why some arrivals have to wait

The street limits both the number of active things and the room their poses need. These limits apply across the whole view. Walking to the other side of a fighter won't make room for a motorcycle.

- Ordinary walkers can share the street. A tall fighter also needs the space overhead. A motorcycle needs the whole fighting area.
- A speech bubble floats over ordinary walkers and gives way when someone needs that overhead space. A fight cloud also spans the overhead space and keeps it. Granny can only lift off if she finds room above her. An overhead struggle needs that space to become a fight cloud.
- Weapons, flying attacks and pickups share a single place. A blade in use can prevent a purse from appearing. A heart can keep a ball out of play. A failed throw doesn't wait in line for the next opening.
- A full street normally delays the next scripted entrance. A repeated wave can skip an unavailable arrival and try again on its next pass. When the street has capacity but the required space is blocked, a walker can be skipped while a rider waits for the street to clear.

## Enemies and pickups

| Opponent       | What to watch for                                                                                                                                                                                                                           |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mafioso        | Can rush from either side, patrol, let you pass or turn back. Swings, thrusts and crossing slashes have different timing. The blade can reach beyond the fighter and disappears when he changes moves. A standing jump can make him flinch. |
| Granny         | Patrols, turns and throws her purse straight ahead. Sometimes she shakes it, shows a bubble and even lifts off if there is room. Hitting grannies builds up the chance of a throw.                                                          |
| Bulldog        | Bounds in from the left and bites during the leap. It can pause to bark and turn. It resists the lift and slam. A low grab sends it away and can draw a compliment in a speech bubble.                                                      |
| Gorilla        | Swings its arms up close, jumps in place to throw a banana or leaps toward you. The banana tumbles and changes height. The landing shakes the street. The gorilla resists the lift and slam.                                                |
| Karate guy     | Rolls into you or stands to fire diagonal and horizontal blasts. A blocked blast can send him back to rolling. He resists the opening punch of the combination, the low grab and the lift and slam.                                         |
| Fatty          | Charges belly first, bumps you and backs away. Trying to hoist him overhead or lift and slam him costs you stamina and leaves you on the ground.                                                                                            |
| Basket baller  | Dribbles in, sometimes takes extra strides, then throws and turns away. The ball changes height unpredictably as it travels. He resists the headbutt.                                                                                       |
| Motorcyclist   | Rides in from the left, bounces away on contact and can come back for another pass. A jumping kick flings the rider away. The crash at the edge earns points.                                                                               |
| Ticket scalper | Usually opens his coat near the middle of the screen and drops a heart or a bomb. Crowd him near the edge and he can run away, then resume his patrol. If his time runs out first, he leaves empty-handed.                                  |

**Granny's purse.** Each player builds up their own chance across encounters, up to a limit. A bubble can mark an increase. When a granny starts checking for a throw, she sets the chance for all grannies on patrol. A successful launch spends some of that player's progress. A new game clears it.

**Karate follow-up.** Crouching with Down alone prevents a particular follow-up during a patrol. The karate guy reads the action you've already taken. A new key press waiting for your fighter to respond comes too late. Other attacks, including the roll itself, can still connect.

**Heart or bomb.** The scalper can try a bomb first. Once a bomb is out, there's no room for a heart. If he skips the bomb, he can offer a heart instead. If another object already occupies the shared place, he drops nothing. Touch the bobbing heart before it leaves to refill stamina and earn points. Reach a sputtering bomb with Down and Attack to send it bouncing away for points. Otherwise the fuse burns down, the street shakes and the blast can throw you off your feet.

## Checkpoints, deaths and clears

**Earning a checkpoint.** Each stretch ends when its encounter finishes. Sometimes that's the moment a guard leaves. Sometimes the camera starts moving again and another enemy must enter before the checkpoint counts. The saved position is a chosen restart point, so you may see part of the street again.

**Restarting.** Each entry gives you fresh stamina and rebuilds the street from your saved stretch. Enemies and flying objects from the old attempt disappear. Earlier stretches stay complete. The stage clock starts from the street's time allowance with a deduction for a later restart. The restart can also change where the final gate holds the view.

**Running out of time.** The clock flashes when time is low. Once it reads zero, each further countdown beat drains stamina. You can still fight, collect a heart or clear the street. A heart restores stamina while the clock stays empty.

**Losing a life.** Some blows spin you around. Others slide you along the ground or throw you through the air. If you have stamina left you can get up. When stamina runs out, the fall and the time spent lying down play out before the game takes a life. This delay matters at the end of a street.

**Clearing a street.** The view must be at the end gate, the final encounter must have finished and everything besides the player must have left. Even a loose projectile or a lingering bubble can delay the clear. Play continues briefly after the clear begins. A normal finish resets the checkpoint and advances the same player.

**A last-moment death.** If the life ends before the clear starts, you must replay the street. If it ends during the clear delay, you lose the life but keep the win. If you play again, the old checkpoint carries into the next street. Street Six handles a late checkpoint from Five or Ten that it doesn't have by starting at the opening with the late restart's time penalty. In a two-player game the win stays with the player who fell.

## The street route

Follow the rows in play order. After Ten the game returns to Six and repeats the later route. The stage counter advances on each clear even when you revisit a street. It rolls over when the display fills.

| Street                                  | How the encounters unfold                                                                                                                                                                                                           |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [One](../src/streets/street-one.ts)     | Mafiosi approach, then Granny joins the patrols. Clear the right-side mafiosi at the guard fight. After the checkpoint a patrol comes back from the left. The bulldog must go before the last slow mafioso enters.                  |
| [Two](../src/streets/street-two.ts)     | Patrols give way to a rush and a scalper with an escort. A gorilla holds the checkpoint. Crossing patrols, another scalper and a recurring rush lead to the last gorilla.                                                           |
| [Three](../src/streets/street-three.ts) | Rushes come from opposite sides. The guard fight waits specifically for the mafiosi from the right. Bulldogs and escorts follow. A karate guard holds the next checkpoint and another closes the street.                            |
| [Four](../src/streets/street-four.ts)   | Gorillas, grannies and a bulldog lead to a karate guard. The scalper follows before the checkpoint counts. Later a gorilla joins Fatty, but Fatty controls the scroll. Knife attacks lead to the final Fatty.                       |
| [Five](../src/streets/street-five.ts)   | Fatty and slow mafiosi lead to a knife fight. The next guard is a basket baller. A scalper follows each guard fight. Restarting on the final stretch brings the gate forward. A motorcycle closes the street.                       |
| [Six](../src/streets/street-six.ts)     | The camera stays free throughout the encounters. The checkpoint follows a mafioso wave. After the bulldog and Granny, mafiosi keep arriving while the karate guy remains.                                                           |
| [Seven](../src/streets/street-seven.ts) | Grannies enter from opposite sides. A gorilla holds the view and draws more mafiosi. After the checkpoint a scalper and Granny precede another wave and a mixed finish with a gorilla and Fatty.                                    |
| [Nine](../src/streets/street-nine.ts)   | Gorillas give way to karate patrols. Stragglers can stay when the gorilla fight begins. Karate reinforcements keep coming. Later the street waits for both the fatties and the gorilla. A mixed wave closes the street.             |
| [Eight](../src/streets/street-eight.ts) | A bulldog ambush and repeated knife attacks lead to a karate guard with Granny reinforcements. A later stop waits for the karate fighters to clear. The street ends with a succession of karate patrols.                            |
| [Ten](../src/streets/street-ten.ts)     | A basket baller and mafiosi lead to a motorcycle guard and a scalper. Riders keep coming before a basket baller holds the next fight. A final-stretch restart moves the gate forward. A mixed group gives way to successive riders. |

## Points, extra lives and high scores

Fighters award points as they react to particular blows. Different moves take different amounts of stamina and pay different scores. Swinging, repeated knee drives and a struggle in a fight cloud earn points in rounds. Once the victim runs out of stamina, the motion can continue without more scoring rounds. Release the command to finish. The swing pays a separate finishing award. Knocking someone away can give you breathing room without scoring. Bomb throws, heart pickups and motorcycle crashes have their own awards. The score rolls over when its display fills.

**Extra lives.** You start with a full stock. When points are awarded, the resulting score is checked against special score ranges. If it falls inside a range and there's room, you earn a life. Jumping straight over the range misses it. Staying inside it can earn more lives on later awards until you're full.

**Time bonus.** A clear normally pays for time left on the clock. A handover cancels the returning player's time bonus for the street already in progress. Entering a new street makes that player eligible again.

The game pays the bonus in rounds, adding the ones, tens and hundreds separately. Each addition can earn a life. Earning a life on the ones adds extra points to the tens. A round that gives a life also resets the remaining round count to the new stock of lives, counting the current round. This is why the score change can differ from the multiplication shown on the completion card. Even with an empty clock, those checks still run. If your score is already in a life range and you have room, you can earn a life and extra points.

**High scores.** When a player runs out of lives, the table inserts their score ahead of the first lower score. Ties stay behind the existing entries. If nobody scores lower, there's no new entry. Type letters or digits for initials, use Backspace to correct them and Enter or Attack to finish. The leave key also ends entry. Waiting too long keeps what you've typed, with a question mark for a blank name. The table keeps the new score when you return to the menu.

## Music and sound effects

### How the theme fits together

The title, menu and fights share a looping [street theme](../src/sounds/street-theme.ts). After the splash and a short pause, the title picks up partway through the refrain. The melody is calling out a fanfare while the accompaniment is already walking underneath it. Switching streets keeps the theme's place.

- The bass repeats a pulse and answers it with a variation.
- The accompaniment plays broken chords, changes harmony, turns back and settles into a walking line.
- The upper voice echoes the pulse, joins the walking line, then climbs into the fanfare. A call, a run, a repeated call and a closing phrase lead back to the opening pattern.

Each part has its own rhythm. A rest leaves the other voices playing. Held notes carry a sound forward, slides bend it toward another pitch and vibrato makes it waver. The sounding parts share the available volume. The game's clock advances the music even while a menu or stage card stays still.

### What can interrupt what

A pitched effect takes over from the music. The theme waits at its current place. Only a higher-priority effect can take over from another effect. Equal or lower requests are discarded. Each effect starts fresh. An interrupted effect is lost. After the last part of the winning effect finishes, the theme resumes after a short pause.

Read this table from the weakest requests to the strongest. Effects on the same row have equal priority.

| Sound                              | What requests it                                                                                 |
| ---------------------------------- | ------------------------------------------------------------------------------------------------ |
| Punch, forward strike or knockback | A short punch, a successful headbutt, a sweep, a shove or the strain of lifting a heavy opponent |
| Footfall or turn                   | A jump landing, a gorilla landing or Granny turning                                              |
| Knee drive                         | Repeated blows while holding a fighter                                                           |
| Knife swing or thrust              | The mafioso's changing cuts                                                                      |
| Jump                               | Taking off for a jump or jumping kick                                                            |
| Award or purse                     | Catching a heart, earning a life or Granny launching her purse                                   |
| Bark                               | The bulldog stopping to bark                                                                     |
| Heavy hit                          | A long punch landing, a low blow, an airborne hit or the player spinning back                    |
| Overhead hold                      | Lifting and holding an opponent                                                                  |
| Blast or recovery                  | A bomb going off, a motorcycle crashing or the rider recovering                                  |
| Finish                             | Throwing the held fighter or the player going down at the end of a life                          |

**A jump.** High and low parts rise together while another changes pitch in a step. The landing has lower priority than the jump. If the jump sound is still playing when you touch down, you won't hear the landing.

**A hold and throw.** A high repeating note, a changing lower pattern and a sliding part loop together. Asking for the hold again leaves the loop running. Releasing it brings in a separate finishing phrase with falling pitches and a buzzing close. A broken hold can stop the loop early. Stopping a particular effect leaves a different effect alone.

**A heart and a life.** Both use the same award chord. Catching a heart follows ordinary priority. Earning a life clears the current effect first so the award can play, unless that chord is already selected. Repeated awards leave the chord playing.

**A shake.** The short impact noise follows the shake independently of pitched effects. The browser briefly mutes the tones while the noise plays. A bomb can therefore produce both the sharp impact and the pitched blast. The noise doesn't replace the selected tune or effect.

**Sound switches.** **F1** toggles all sound. **F2** toggles the theme and leaves effects available. Muting pauses the affected playback. Returning to the menu selects music again. Entering play stops a lingering death sound if it's still selected.
