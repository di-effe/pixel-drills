---
id: proportions
title: Proportions, silhouette and views
---
A game character is read in a fraction of a second, at 16 or 32 pixels tall. Three decisions do most of the work: how tall it is in heads (measured in head heights), what its outline looks like, and from which view it is drawn.

## Proportions {#proportions}
Proportion is measured in **heads**: the height of the whole character divided by the height of its head.
- **Chibi** (2 to 3 heads). A big head, short body, short legs. Easy to read and to give a face at small sizes.
- **Cartoon** (4 to 5 heads). The common choice for readable game characters.
- **Heroic** (about 6 heads) and **realistic** (7 to 8 heads). More room for the body, but the head is small.
- **Pixels set the limit.** At 32 px, an 8-head character has a head of 4 px, which has no room for a face. At 16 px, even a 4-head character has a head of 4 px. Choose the style from the canvas (the size of your picture), not the other way round.
- **Be consistent.** All characters of a game use the same style and a similar head size, or they will not look like one world.

```figure
renderer: character
params: { heads: 2 }
caption: Chibi (about 2 heads): a big head, short body.
scale: 6
---
renderer: character
params: { heads: 4 }
caption: Cartoon (4 heads): the common choice.
scale: 6
---
renderer: character
params: { heads: 6 }
caption: Heroic (about 6 heads).
scale: 6
---
renderer: character
params: { heads: 8 }
caption: Realistic (8 heads): the head is small.
scale: 6
```

```figure
renderer: character
params: { h: 16, heads: 4 }
caption: 16 px, 4 heads: the head is 4 px, with room for two eyes.
scale: 10
---
renderer: character
params: { h: 16, heads: 8 }
caption: 16 px, 8 heads: the head is 2 px. There is no room for a face.
scale: 10
```

## Silhouette {#silhouette}
The silhouette is the outline of the character filled with one colour. If you can tell who it is, and what it is doing, from the silhouette alone, the design works.
- **Make the parts visible.** Head, arms, legs and any prop (a sword, a hat) should each show against the background.
- **Pull limbs away from the body** in key poses. An arm pressed against the torso disappears in the outline.
- **Give each character a distinct feature.** A hat, a cape, a big weapon or an unusual body shape makes the character easy to tell from the others.
- **Test it.** Fill the character with black and view it at 1x.

```figure
renderer: character
params: { heads: 4, silhouette: true }
caption: Arms pressed to the body, legs almost touching: nearly one block.
scale: 7
---
renderer: character
params: { heads: 4, spread: 4, legGap: 2, silhouette: true }
caption: Arms away and a gap between the legs: the parts show in the outline.
scale: 7
```

## Views {#views}
- **Front**: symmetrical, with two eyes and two legs side by side.
- **Side**: a narrower body, one eye near the front edge, and a foot that points to the walking direction.
- **Three-quarter**: in between, and the most work to draw.
Keep one view for all frames and all characters in one game. A front-facing character beside a side-facing enemy looks like two different games. Many games draw only a side view and mirror it for the other direction.

```figure
renderer: character
params: { heads: 4, view: front }
caption: Front: symmetrical, two legs side by side.
scale: 7
---
renderer: character
params: { heads: 4, view: side }
caption: Side: a narrower body, the foot points the way it walks.
scale: 7
```
