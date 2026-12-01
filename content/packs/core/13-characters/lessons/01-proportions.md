---
id: proportions
title: Proportions, silhouette and views
---
A game character is read in a fraction of a second, at 16 or 32 pixels tall. Three decisions do most of the work: how tall it is in heads, what its outline looks like, and from which view it is drawn.

## Proportions {#proportions}
Proportion is measured in **heads**: the height of the whole character divided by the height of its head.
- **Chibi** (2 to 3 heads). A big head, short body, short legs. Easy to read and to give a face at small sizes.
- **Cartoon** (4 to 5 heads). The common choice for readable game characters.
- **Heroic** (about 6 heads) and **realistic** (7 to 8 heads). More room for the body, but the head is small.
- **Pixels set the limit.** At 32 px, an 8-head character has a head of 4 px, which has no room for a face. At 16 px, even a 4-head character has a head of 4 px. Choose the style from the canvas, not the other way round.
- **Be consistent.** All characters of a game use the same style and a similar head size, or they will not look like one world.

## Silhouette {#silhouette}
The silhouette is the outline of the character filled with one colour. If you can tell who it is, and what it is doing, from the silhouette alone, the design works.
- **Make the parts visible.** Head, arms, legs and any prop (a sword, a hat) should each show against the background.
- **Pull limbs away from the body** in key poses. An arm pressed against the torso disappears in the outline.
- **Give each character a distinct feature.** A hat, a cape, a big weapon or an unusual body shape makes the character easy to tell from the others.
- **Test it.** Fill the character with black and view it at 1x.

## Views {#views}
- **Front**: symmetrical, with two eyes and two legs side by side.
- **Side**: a narrower body, one eye near the front edge, and a foot that points to the walking direction.
- **Three-quarter**: in between, and the most work to draw.
Keep one view for all frames and all characters in one game. A front-facing character beside a side-facing enemy looks like two different games. Many games draw only a side view and mirror it for the other direction.
