# Everything has to be ridiculous

[Documentation](README.md) · [Artwork files](../assets/README.md) · [Game rules](gameplay/index.md)

Bad Street Brawler Remade is an 8-bit slapstick cartoon. Give every part of it a joke, right down to the last tooth in the HUD. Our hero has the shoulders of a prizefighter, the knees of a stork and a serious problem with a dog attached to his boot.

## Start with the gag

Take a grand gesture and give it an embarrassing consequence. The brawler bursts through a brick wall, strikes a pose and gets a brick on the head. Granny wins a magnificent cup. Someone has to get the bulldog out of it.

Keep the characters in on the joke. Give them long noses, daft expressions, big shoes, dangerous handbags and very specific grievances. A ridiculous thing happening to someone who takes it seriously is funnier than a caption explaining it.

| Part of the game      | What to aim for                                                                                                                                                  |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Title and menus       | Use the street itself. Nail the title to a post, scrawl the lettering, hang the choices beside the commotion. Give the player a clear patch to read.             |
| Streets and scenery   | A prop should suggest what could go wrong. If you draw a bin, imagine who could get stuck in it. Keep the floor, hazards and silhouettes easy to distinguish.    |
| Fighters              | Make the wind-up readable in silhouette. Push the recoil past dignified, hold the stupid face long enough to see it and let the character recover.               |
| HUD and score screens | Make the information part of the joke. The scoreboard can lose teeth. Even the high-score leader has a sausage drying on the line.                               |
| Sound and motion      | Let a short beat set up the punchline. Leave room to hear the hit and see the result. A joke must never change when a move connects or drown out a gameplay cue. |

## Draw for the small screen

Use the game's own title, streets and sprites as the visual reference. Think ink outlines, broad shapes, loud flat colors, hard pixel edges and little patches of checkerboard shading. Save white and yellow for the things that need to leap off the screen. Keep the brick red, the ridiculous pink muscles and the royal blue. Leave out glossy tournament poses, cinematic lighting and neon gradients.

Check the art at the game's native size and at the displayed aspect ratio. Can you tell what happened from the silhouette? Can you still read the score in the middle of the commotion? If the answer to either is no, simplify the picture.

## Fourteen bad neighborhoods

![The brawler picks a fight outside the pizza shop, the zoo, the laundromat and eleven more street landmarks.](streets.webp)

This loop shows a couple of seconds from each [street](../assets/graphics/panoramas/README.md). Each clip starts a fresh game, so you can compare the openings. Record it again with [the street recorder](../tools/streets-webp.mjs) after changing a street’s opening or the panel.

The brawl starts at the pizza shop, the zoo, the laundromat, the docks and the basketball court. It puts on airs along Bank Row and at the Ritz, loses them on the neon Strip and lands in the scrapyard. Then come the fair, the noodle bars, Bingo Avenue and the boxing gym, and the Plaza has dressed up for the winner.

Every stop has a joke of its own. The pizza shop has enough empty boxes to build another floor. Outside the Ritz the cinema lights shine in the puddles and the rats have popcorn. Give each block a landmark you can recognize at a glance. Leave the scraps along the curb so you can still see a low kick coming.

## The street cast

Keep the same pools of light across a move. The player’s hair and boots share a lemon highlight and an amber shadow. Coral muscles meet burgundy shadow under the arm and jaw. Keep his teeth and shorts readable when he folds up for a kick. The Thug’s white quiff, Granny’s spotted dress and the Bruiser’s blue checks should stay recognizable even in a heap.

Watch the planted foot, then follow the hand or weapon through the swing. Let the fist come back inside the same canvas. Keep the basketball seams turning in flight, give the purse a tilt and let the fuse flare. Speech bubbles stay over the spot where the words were said, bobbing gently upward so they can still be read.

## The scoreboard has teeth

![The brawler blinks, the right-hand portrait changes from bulldog to thug, granny and gorilla, and hits knock teeth that tumble off the panel.](hud.gif)

This loop draws the game’s HUD through a staged fight, so you can see lost teeth, dazed faces and each change of opponent. Record it again with [the HUD recorder](../tools/hud-gif.mjs) after changing the panel.

The [HUD](../src/hud/hud.ts) hangs on a brick wall. The grinning brawler stands for the player. Give him eyebrows thick enough to lift weights and a chin with its own biceps. Keep that jaw in place when he blinks or sees stars. The other end of the panel belongs to whoever is being fought, with a portrait that has its own idle gag and dazed face. The bulldog is the house mascot and stands in when nobody is.

| Opponent    | Idle gag                                     | Seeing stars                               |
| ----------- | -------------------------------------------- | ------------------------------------------ |
| Thug        | The shades slide down his nose               | Shades askew, teeth on show                |
| Granny      | Her glasses glint as she plots               | The false teeth leave without her          |
| Shorty      | He peeks out from under the hat              | The hat pops off a lumpy bald head         |
| Bruiser     | A gold tooth in a wide, gritted grin         | The pompadour flops                        |
| Dribbler    | A basketball lands in his locks              | Spiral eyes and locks everywhere           |
| Biker       | The visor goes up                            | A cracked visor and crossed eyes           |
| Black Belt  | A mighty kiai                                | The hair flops over the headband           |
| Gorilla     | A big toothy grimace                         | Eyes wide, tongue hanging out              |
| Bulldog     | Pants                                        | A bandaged brow                            |
| Businessman | He bawls into a phone the size of a brick    | Hair on end, tongue out, still on the line |
| Old man     | He nods off and blows a bubble with his nose | The cap flies off a bald head              |
| Cat lady    | She shuts her eyes and puckers up            | The curlers fly off without her            |
| Cat         | It licks a paw as if nothing happened        | Every hair on end                          |
| Pimp        | He fans himself with banknotes               | The hat crumples and the tongue hangs out  |
| Street girl | She files her nails                          | The gum bursts all over her face           |

- Each pair of yellow underpants on the clothesline is a life. The high-score panel hangs a sausage out of the dog's reach.
- The player has square teeth. The opponent has fangs. Count the remaining teeth to read stamina. An empty mouth still has gums. When the opponent leaves, the whole mouth disappears.
- On a hit, take away the lost teeth immediately. Pop a star in the gap, cross the eyes, then let the face recover. Each lost tooth hops out of the gum, tumbles off the panel and drops into the street, gone in under a second. Neighbours fly apart, and the same gap always gives the same flight. A different opponent arriving with fewer teeth gets a fresh mouth.
- The brawler blinks, the dog pants and the dynamite fuse spits sparks. When time runs low, the spark flashes opposite the digits. The fuse is a warning, with no explosion in the street.

The stage advances these poses once per running clock update. Use [the same millisecond holds](../src/timing.ts) as the street characters. The browser has no separate animation timer for the HUD. Drawing the same moment twice must give the same picture. Keep the stage cards still. Falling teeth are the only part of the panel allowed past its edge, and a paused clock sweeps them away.

## Before shipping a joke

Try the busiest scene, the last life and a nearly empty clock. Check every digit, then step through a hit one picture at a time. Make sure a new player or opponent inherits no dazed expression. Finally, look at the screen with the sound off. **What's ridiculous about it?** If the only answer is the font, go back to the drawing board.
