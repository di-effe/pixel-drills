---
id: curves-and-weight
title: Curves and line weight
---
Straight lines have one rhythm. Curves have a rhythm that changes, and the change has to be smooth.

## Curves {#curves}
A straight line is easy because it has one steady rhythm. A **curve** is a line that keeps turning, so its rhythm keeps changing. This section shows how, step by step, using one small curve.

### Walk along it {#walk}
Imagine you walk along the top-left part of a circle, from the very top round to the right-hand side, and you count your steps.
- At the **top** the ground is almost flat. You walk several pixels sideways before you have to go down one.
- Further round, the curve slopes down more. Now you only walk 2 pixels sideways before you go down one.
- Then you reach a place where you go **one pixel across and one pixel down**, again and again. That is a diagonal.
- After that the curve is steeper than a diagonal. Now you go several pixels **down** before you shift one pixel sideways.

```figure
renderer: pixel-art
params: { art: ["ffff.........", "....ff.......", "......ff.....", "........o....", ".........o...", "..........s..", "..........s..", "...........s.", "...........s.", "............s", "............s", "............s", "............s"], palette: { f: "#f2d16b", o: "#ff6e5a", s: "#6fb0ff", p: "#f2d16b", q: "#e08a4a", g: "#59678f" } }
caption: The same curve in three colours. Yellow: the flat part. Red: the diagonal part. Blue: the steep part.
scale: 14
```

### What is the 45° point? {#fortyfive}
An angle of 45° is exactly a diagonal: one pixel across for every one pixel down, like the diagonal of a square. You met it in the Runs lesson as the 1:1 line, where every run is 1.

```figure
renderer: lines-figure
params: { ratio: 4, length: 12 }
caption: Flatter than 45°: long runs sideways.
scale: 10
---
renderer: lines-figure
params: { runs: [1, 1, 1, 1, 1, 1] }
caption: Exactly 45°: one across, one down. Every run is 1.
scale: 10
---
renderer: lines-figure
params: { runs: [4, 4, 4], steep: true }
caption: Steeper than 45°: long runs going down.
scale: 10
```

The **45° point** of a curve is the place where the curve runs along that diagonal. It is the red part in the first (yellow, red and blue) picture at the top of Curves. On one side of it the curve is flatter than a diagonal, on the other side it is steeper.

```figure
renderer: pixel-art
params: { art: [".....g.................", "......g................", ".......g...............", "........g..............", ".........g.............", ".....ffff.g............", ".........ffg...........", "...........ff..........", ".............o.........", "..............o........", "...............f.......", "...............fg......", "................fg.....", "................f.g....", ".................f.g...", ".................f..g..", ".................f...g.", ".................f....g", ".......................", ".......................", ".......................", ".......................", "......................."], palette: { f: "#f2d16b", o: "#ff6e5a", s: "#6fb0ff", p: "#f2d16b", q: "#e08a4a", g: "#8aa0d0" } }
caption: The dim line is a 45° diagonal. The curve runs along it for four pixels (the two red ones and the yellow pixel on each side): that is the 45° point. Before it the curve is flatter than the diagonal, after it steeper.
scale: 11
```

### Read the runs {#readruns}
Now count the pixels in each straight stretch, starting at the top. Each stretch is a **run**: it goes sideways in the first half of the curve and downward in the second half.

```figure
renderer: pixel-art
params: { art: ["pppp.........", "....qq.......", "......pp.....", "........o....", ".........o...", "..........q..", "..........q..", "...........p.", "...........p.", "............q", "............q", "............q", "............q"], palette: { f: "#f2d16b", o: "#ff6e5a", s: "#6fb0ff", p: "#f2d16b", q: "#e08a4a", g: "#59678f" } }
caption: Each stretch has its own colour so you can count them. From the top: 4, 2, 2, 1, 1, 2, 2, 4. The red ones are the 45° point.
scale: 14
```

Read those numbers: **4, 2, 2, 1, 1, 2, 2, 4**. They shrink to 1 at the 45° point and then grow again, the same way down the other side. That is a smooth curve: the lengths fall once and rise once.

### Draw it step by step {#build}
1. Start at the flat end with the longest run: 4 pixels.
2. Make each run a little shorter: 2, then 2.
3. Reach the diagonal: two runs of 1.
4. Now go back up the same numbers, turned on their side: 2, 2, then 4 pixels going down.

```figure
renderer: pixel-art
params: { art: ["pppp.........", ".............", ".............", ".............", ".............", ".............", ".............", ".............", ".............", ".............", ".............", ".............", "............."], palette: { f: "#f2d16b", o: "#ff6e5a", s: "#6fb0ff", p: "#f2d16b", q: "#e08a4a", g: "#59678f" } }
caption: Step 1: a long flat run of 4.
scale: 9
---
renderer: pixel-art
params: { art: ["pppp.........", "....qq.......", "......pp.....", ".............", ".............", ".............", ".............", ".............", ".............", ".............", ".............", ".............", "............."], palette: { f: "#f2d16b", o: "#ff6e5a", s: "#6fb0ff", p: "#f2d16b", q: "#e08a4a", g: "#59678f" } }
caption: Step 2: then 2 and 2.
scale: 9
---
renderer: pixel-art
params: { art: ["pppp.........", "....qq.......", "......pp.....", "........o....", ".........o...", ".............", ".............", ".............", ".............", ".............", ".............", ".............", "............."], palette: { f: "#f2d16b", o: "#ff6e5a", s: "#6fb0ff", p: "#f2d16b", q: "#e08a4a", g: "#59678f" } }
caption: Step 3: the diagonal, two runs of 1.
scale: 9
---
renderer: pixel-art
params: { art: ["pppp.........", "....qq.......", "......pp.....", "........o....", ".........o...", "..........q..", "..........q..", "...........p.", "...........p.", "............q", "............q", "............q", "............q"], palette: { f: "#f2d16b", o: "#ff6e5a", s: "#6fb0ff", p: "#f2d16b", q: "#e08a4a", g: "#59678f" } }
caption: Step 4: the same numbers back up, going down: 2, 2, 4. Done.
scale: 9
```

A bigger circle uses the same idea with more steps in between. Here the numbers are 5, 3, 2, 1, 1, 1, 1, 1, 1, 2, 3, 5. There are more pixels, but the rhythm is the same: down to 1, then back up.

**Why so many 1s in the middle?** Around the 45° point the curve is neither flat nor steep, so for a while every run rounds to 1. A small circle has only two 1s, as in the first example. Roughly, the bigger the circle, the longer that diagonal stretch lasts. At other sizes the numbers shift a little (a radius-20 arc reads 5, 3, 2, 2, 1, 1, 1, 1, 1, 2, 2, 3, 5: it has five 1s, not six, because one pixel sits exactly on the diagonal and counts once), but the rule is always the same: the lengths fall once and rise once.

```figure
renderer: pixel-art
params: { art: ["ppppp..............", ".....qqq...........", "........pp.........", "..........o........", "...........o.......", "............o......", ".............o.....", "..............o....", "...............o...", "................q..", "................q..", ".................p.", ".................p.", ".................p.", "..................q", "..................q", "..................q", "..................q", "..................q"], palette: { f: "#f2d16b", o: "#ff6e5a", s: "#6fb0ff", p: "#f2d16b", q: "#e08a4a", g: "#59678f" } }
caption: A bigger arc: 5, 3, 2, 1, 1, 1, 1, 1, 1, 2, 3, 5. More pixels, the same smooth rhythm.
scale: 10
---
renderer: lines-figure
params: { disc: 16 }
caption: A whole circle is four such arcs, mirrored.
scale: 9
```

The classic mistake is a stretch that jumps back: 3, 1, 3 in the middle of a curve. The eye sees a bump or a flat spot. The rule is simple: along a curve the run lengths should only get shorter, then only get longer, and the turn should happen once.

```figure
renderer: lines-figure
params: { art: ["xxxx...........", "....xx.........", "......ooo......", ".........x.....", "..........x....", "...........x...", "............x..", ".............x.", ".............x.", "..............x", "..............x", "..............x", "..............x"] }
caption: A bump. The stretches read 4, 2, 3, 1, 1, 1, 1, 2, 4. The red stretch of 3 comes after a 2, so the lengths grow again before the turn and the eye sees a flat spot.
scale: 9
---
renderer: pixel-art
params: { art: ["pppp.........", "....qq.......", "......pp.....", "........o....", ".........o...", "..........q..", "..........q..", "...........p.", "...........p.", "............q", "............q", "............q", "............q"], palette: { f: "#f2d16b", o: "#ff6e5a", s: "#6fb0ff", p: "#f2d16b", q: "#e08a4a", g: "#59678f" } }
caption: A smooth arc for comparison: 4, 2, 2, 1, 1, 2, 2, 4. No flat spot.
scale: 9
```

How to fix a bump:
- Find the stretch that breaks the sequence.
- Shift it so the lengths change by one step at a time.
- Re-check by drawing the curve again at a larger size if the shape is too small to read.

## Line weight {#weight}
Line weight is how thick the line is. In pixel art you mostly choose between 1 px and 2 px. A 1-px line is crisp and is the default for outlines (the line around the edge of a shape) on small sprites (the small pictures that make up game characters and objects). A 2-px line is bolder and reads better on large shapes or at a distance.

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
- a thicker line along the bottom of a shape (the side away from the light), to suggest weight
- a thin line for inner details and a thicker line for the silhouette (the outer shape)
- tapering a line toward its end (below)

```figure
renderer: lines-figure
params: { art: ["xxxx............", "xxxxxxxx........", "xxxxxxxxxxxxxxxx", "xxxxxxxx........", "xxxx............"] }
caption: A taper. The stroke is 5 px thick at the left and ends in a 1-px tip, which suggests speed or a sharp point.
scale: 10
```

Do it as a choice, and make it the same way everywhere. Later, anti-aliasing (smoothing an edge with in-between colours) will give you more ways to soften or taper lines; for now, practise keeping weight even.
