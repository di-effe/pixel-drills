---
id: curves-and-weight
title: Curves and line weight
---
Straight lines have one rhythm. Curves have a rhythm that changes, and the change has to be smooth.

## Curves {#curves}
Think of a curve as a line whose angle keeps changing. Its runs change with it. Start at the flat top of a circle: the runs are long. As the curve turns downward the runs get shorter, until they are 1 pixel at the 45° point. Past that the line is steeper than diagonal, so the long stretches now run vertically, and they grow again.

A smooth quarter arc might read 6, 3, 2, 1, 1, 2, 3 (long runs, short runs, then long vertical runs). The lengths fall and rise **steadily**.

```figure
renderer: lines-figure
params: { arc: [16, 12] }
caption: A smooth quarter arc. Long runs at the flat start, short runs around the 45° point, long vertical runs at the end. The lengths fall once and rise once.
scale: 9
---
renderer: lines-figure
params: { disc: 16 }
caption: A circle is four such arcs, mirrored. Every edge follows the same smooth rhythm.
scale: 9
```

The classic mistake is a stretch that jumps back: 3, 1, 3 in the middle of a curve. The eye sees a bump or a flat spot. The rule is simple: along a curve the run lengths should only get shorter, then only get longer, and the turn should happen once.

```figure
renderer: lines-figure
params: { art: ["xxxx...........", "....xx.........", "......ooo......", ".........x.....", "..........x....", "...........x...", "............x..", ".............x.", ".............x.", "..............x", "..............x", "..............x", "..............x"] }
caption: A bump. The stretches read 4, 2, 3, 1, 1, 1, 1, 2, 4. The red stretch of 3 comes after a 2, so the lengths grow again before the turn and the eye sees a flat spot.
scale: 9
---
renderer: lines-figure
params: { arc: [15, 13] }
caption: The same size, fixed. The lengths now only fall, then only rise, so there is no flat spot.
scale: 9
```

How to fix a bump:
- Find the stretch that breaks the sequence.
- Shift it so the lengths change by one step at a time.
- Re-check by drawing the curve again at a larger size if the shape is too small to read.

## Line weight {#weight}
Line weight is how thick the line is. In pixel art you mostly choose between 1 px and 2 px. A 1-px line is crisp and is the default for outlines on small sprites. A 2-px line is bolder and reads better on large shapes or at a distance.

```figure
renderer: lines-figure
params: { art: ["....xxxxxx....", "...xccccccx...", "..xccccccccx..", ".xccccccccccx.", "xccccccccccccx", "xccccccccccccx", "xccccccccccccx", "xccccccccccccx", "xccccccccccccx", "xccccccccccccx", ".xccccccccccx.", "..xccccccccx..", "...xccccccx...", "....xxxxxx...."] }
caption: A 1-px outline. Crisp, and the usual choice for small sprites.
scale: 8
---
renderer: lines-figure
params: { art: ["....xxxxxx....", "...xxxxxxxx...", "..xxccccccxx..", ".xxccccccccxx.", "xxccccccccccxx", "xxccccccccccxx", "xxccccccccccxx", "xxccccccccccxx", "xxccccccccccxx", "xxccccccccccxx", ".xxccccccccxx.", "..xxccccccxx..", "...xxxxxxxx...", "....xxxxxx...."] }
caption: A 2-px outline. Bolder, but it takes a lot of room from the fill on a small shape.
scale: 8
```

Keep the weight **consistent** inside one picture. A sprite with a 1-px outline on the head and a 2-px outline on the legs looks like two different drawings.

```figure
renderer: lines-figure
params: { art: ["....xxxxxx....", "...xccccccx...", "..xccccccccx..", ".xccccccccccx.", "xccccccccccccx", "xccccccccccccx", "xccccccccccccx", "xxccccccccccxx", "xxccccccccccxx", "xxccccccccccxx", ".xxccccccccxx.", "..xxccccccxx..", "...xxxxxxxx...", "....xxxxxx...."] }
caption: Inconsistent weight. 1 px at the top, 2 px at the bottom, with no reason for the change. It looks like two drawings joined together.
scale: 8
```

You can break the rule on purpose:
- thicker lines on the shadow side of a form, to suggest weight
- a thin line for inner details and a thicker line for the silhouette
- tapering a line toward its end (below)

```figure
renderer: lines-figure
params: { art: ["xxxx............", "xxxxxxxx........", "xxxxxxxxxxxxxxxx", "xxxxxxxx........", "xxxx............"] }
caption: A taper. The stroke is 5 px thick at the left and ends in a 1-px tip, which suggests speed or a sharp point.
scale: 10
```

Do it as a choice, and make it the same way everywhere. Later, anti-aliasing will give you more ways to soften or taper lines; for now, practise keeping weight even.
