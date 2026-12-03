---
id: primitives-and-silhouettes
title: Primitives and silhouettes
---
Before shading, outlines or colour, an object has to be the right shape. This page is about building that shape and testing it.

## Primitives {#primitives}
Almost every object can be broken into **primitives**: circles, rectangles and triangles. A tree is a circle on a rectangle. A house is a rectangle under a triangle. A snowman is three circles. A potion is a circle, a narrow rectangle and a small cork.

```figure
renderer: pixel-art
params: { art: ["................", ".....gggggg.....", "....gggggggg....", "...gggggggggg...", "..gggggggggggg..", "..gggggggggggg..", "..gggggggggggg..", "..gggggggggggg..", "..gggggggggggg..", "...gggggggggg...", "....gggggggg....", ".....gggggg.....", ".......bb.......", ".......bb.......", ".......bb.......", ".......bb.......", ".......bb.......", ".......bb.......", ".......bb.......", "................"], palette: { g: "#4f9a4a", b: "#8a5a36", w: "#d9c9a8", r: "#b0503a", d: "#5a3a22", s: "#f0f0f5", p: "#b04a9a", k: "#c9a86a" } }
caption: A tree: a circle on a rectangle.
scale: 8
---
renderer: pixel-art
params: { art: ["................", ".......rr.......", "......rrrr......", ".....rrrrrr.....", "....rrrrrrrr....", "...rrrrrrrrrr...", "..rrrrrrrrrrrr..", ".rrrrrrrrrrrrrr.", "rrrrrrrrrrrrrrrr", "..wwwwwwwwwwww..", "..wwwwwwwwwwww..", "..wwwwwwwwwwww..", "..wwwwwdddwwww..", "..wwwwwdddwwww..", "..wwwwwdddwwww..", "..wwwwwdddwwww..", "..wwwwwdddwwww..", "................"], palette: { g: "#4f9a4a", b: "#8a5a36", w: "#d9c9a8", r: "#b0503a", d: "#5a3a22", s: "#f0f0f5", p: "#b04a9a", k: "#c9a86a" } }
caption: A house: a rectangle under a triangle.
scale: 8
---
renderer: pixel-art
params: { art: ["................", "......ssss......", "......ssss......", ".....ssssss.....", "......ssss......", "......ssss......", ".....ssssss.....", ".....ssssss.....", "....ssssssss....", ".....ssssss.....", ".....ssssss.....", ".....ssssss.....", "....ssssssss....", "....ssssssss....", "....ssssssss....", "....ssssssss....", "....ssssssss....", "....ssssssss....", ".....ssssss.....", "................"], palette: { g: "#4f9a4a", b: "#8a5a36", w: "#d9c9a8", r: "#b0503a", d: "#5a3a22", s: "#f0f0f5", p: "#b04a9a", k: "#c9a86a" } }
caption: A snowman: three circles, largest at the bottom.
scale: 8
---
renderer: pixel-art
params: { art: ["................", "................", "......kkkk......", "......kkkk......", "......kkkk......", "......pppp......", "......pppp......", "......pppp......", "....pppppppp....", "...pppppppppp...", "...pppppppppp...", "..pppppppppppp..", "..pppppppppppp..", "..pppppppppppp..", "..pppppppppppp..", "...pppppppppp...", "...pppppppppp...", "....pppppppp....", "......pppp......", "................"], palette: { g: "#4f9a4a", b: "#8a5a36", w: "#d9c9a8", r: "#b0503a", d: "#5a3a22", s: "#f0f0f5", p: "#b04a9a", k: "#c9a86a" } }
caption: A potion: a circle, a narrow rectangle and a cork.
scale: 8
```

Work from the largest primitive to the smallest. Get the big shapes and their proportions right first, then add the small ones. Details placed on a weak base shape never rescue it.

Mix primitive types in one object. A shape built only from circles looks soft and bland; a circle next to a straight edge or a point gives contrast (a clear difference between two things), and contrast is what makes a shape interesting.

## Silhouette {#silhouette}
The **silhouette** is the object's outline filled with one flat colour. It is the first thing a player sees, and at 16×16 it is almost the only thing. If the silhouette is unclear, no amount of shading will fix it.

```figure
renderer: character
params: { heads: 4, view: front }
caption: The figure in colour: arms pressed to the body, legs almost touching.
scale: 9
---
renderer: character
params: { heads: 4, view: front, silhouette: true }
caption: The same figure as a silhouette. Almost one block: you cannot tell the arms from the body, and the legs are a lump with a tiny notch.
scale: 9
---
renderer: character
params: { heads: 4, view: front, spread: 4, legGap: 2, silhouette: true }
caption: Arms away from the body and a gap between the legs: now it reads as a person.
scale: 9
```

Test it early. Fill the sprite with a single colour (or view it as pure black) and ask: can I still tell what it is? Can I tell it apart from the other objects in the game?

How to strengthen a silhouette:
- **Exaggerate** the feature that defines the object: a long blade, a tall hat, big ears.
- **Keep gaps** between parts that should read separately (the empty space around and between the parts is called **negative space**, covered again in the Value module). An arm pressed against the body merges with it; leave a pixel of space.
- **Make objects different**. Two enemies with the same silhouette are hard to tell apart in play.
- **Check at 1×**, at the size the player sees. A detail that disappears there is not part of the silhouette.
