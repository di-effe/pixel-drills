---
id: clean-outlines
title: Clean outlines and inner lines
---
A good outline is boring: one pixel thick, with no lumps. Most outline problems are the same ones you met in the Lines module.

## Doubles in outlines {#doubles}
Where an outline steps diagonally, each pixel should touch the next only at a corner. A pixel that also touches a neighbour straight above or beside it forms an L-corner: a **double**. The outline looks two pixels thick at that spot.

The fix is to remove the corner pixel. The pixels on either side still touch diagonally, so the outline stays closed. Most editors have a pixel-perfect pencil mode that removes doubles as you draw (in Aseprite, tick "Pixel-perfect" in the bar above the canvas while the Pencil is selected).

```figure
renderer: pixel-art
params: { art: ["....xxxxxx....", "...xccccccx...", "..xccccccccx..", ".xccccccccccx.", "xccccccccccccx", "xccccccccccccx", "xccccccccccccx", "xccccccccccccx", "xccccccccccccx", "xccccccccccccx", ".xccccccccccx.", "..xccccccccx..", "...xccccccx...", "....xxxxxx...."], palette: { x: "#f2d16b", c: "#6b78a8" } }
caption: A clean 1-px outline.
scale: 8
---
renderer: pixel-art
params: { art: ["....xxxxxx....", "...xccccccx...", "..xocccccccx..", ".xccccccccccx.", "xccccccccccccx", "xccccccccccccx", "xccccccccccccx", "xccccccccccccx", "xccccccccccccx", "xccccccccccccx", ".xccccccccccx.", "..xccccccccx..", "...xccccccx...", "....xxxxxx...."], palette: { x: "#f2d16b", c: "#6b78a8", o: "#ff6e5a" } }
caption: A double (red): it touches the outline above and beside it, so the outline looks two pixels thick here.
scale: 8
```

To find doubles, follow the outline slowly at high zoom. Then check at 1×: a double often shows up there as a dark lump on the edge.

## Inner lines {#inner}
**Inner lines** are lines inside the outline that separate parts: an arm from a torso, a sleeve from a hand, a lid from a box. They tell the eye where one form ends and the next begins.

Rules of thumb:
- Make inner lines **lighter** (closer to the fill) than the outer outline. The outer outline is the loudest line; inner lines are quieter.
- Use inner lines only where two forms overlap. If a change of colour already separates two parts, the line may not be needed.
- Do not add many. Too many lines make a small sprite look busy and flatten its volume.

```figure
renderer: pixel-art
params: { art: ["..xxxxxxxxxxxx..", ".xccccccccccccx.", "xccccccccccccccx", "xiiiiiiiiiiiiiix", "xccccccccccccccx", "xccccccssccccccx", "xccccccccccccccx", "xccccccccccccccx", ".xxxxxxxxxxxxxx."], palette: { x: "#1b1b24", c: "#8a5a36", i: "#b98a58", s: "#f2d16b" } }
caption: One inner line, lighter than the outline: it shows where the lid ends.
scale: 9
---
renderer: pixel-art
params: { art: ["..xxxxxxxxxxxx..", ".xcxcccxcccxcxcx", "xccxcccxcccxcccc", "xxxxxxxxxxxxxxxx", "xcxccxcccxccxccx", "xcxccxssxccxccxx", "xcxccxcccxccxccx", "xccxcccxcccxcccx", ".xxxxxxxxxxxxxx."], palette: { x: "#1b1b24", c: "#8a5a36", i: "#b98a58", s: "#f2d16b" } }
caption: Too many lines, as dark as the outline. The small shape turns busy and flat.
scale: 9
```

## Outline colour {#colour}
Pick an outline darker than the fill it surrounds. If the outline is lighter than the fill, the shape reads as inside-out. For a coloured outline, take the darkest colour of the sprite's ramp, which already has the hue shift. For a black outline, near-black with a slight tint blends better than pure black.

```figure
renderer: pixel-art
params: { art: ["....xxxx....", "..xxccccxx..", ".xccccccccx.", ".xccccccccx.", "xccccccccccx", "xccccccccccx", "xccccccccccx", "xccccccccccx", ".xccccccccx.", ".xccccccccx.", "..xxccccxx..", "....xxxx...."], palette: { x: "#1b1b24", c: "#8a5a36" } }
caption: Darker than the fill: the shape reads as a solid object.
scale: 8
---
renderer: pixel-art
params: { art: ["....xxxx....", "..xxccccxx..", ".xccccccccx.", ".xccccccccx.", "xccccccccccx", "xccccccccccx", "xccccccccccx", "xccccccccccx", ".xccccccccx.", ".xccccccccx.", "..xxccccxx..", "....xxxx...."], palette: { x: "#f2d9a8", c: "#6a4a2e" } }
caption: Lighter than the fill: it looks inside-out, like a hole with a glowing rim.
scale: 8
```
