---
id: runs
title: Runs, ratios and clean lines
---
A line in pixel art is not drawn; it is counted. The eye reads a line as straight when its pixels follow one steady rhythm. Learn to see that rhythm and you can spot a bad line at a glance.

## Runs and steps {#runs}
Take a shallow line, one that slopes gently down to the right. Read it like a staircase. You walk along a flat piece, then take **one step** down, walk along another flat piece, take one step down, and so on.

```figure
renderer: pixel-art
params: { art: ["xxx.........", "...xxx......", "......xxx...", ".........xxx"], palette: { x: "#f2d16b", p: "#f2d16b", q: "#e08a4a", o: "#ff6e5a" } }
caption: 1. A shallow line. It slopes gently down to the right, like a staircase with wide, low stairs.
scale: 16
---
renderer: pixel-art
params: { art: ["ppp.........", "...qqq......", "......ppp...", ".........qqq"], palette: { x: "#f2d16b", p: "#f2d16b", q: "#e08a4a", o: "#ff6e5a" } }
caption: 2. The runs. Each colour is one run: three pixels side by side in one row. 4 runs.
scale: 16
---
renderer: pixel-art
params: { art: ["xxx.........", "...oxx......", "......oxx...", ".........oxx"], palette: { x: "#f2d16b", p: "#f2d16b", q: "#e08a4a", o: "#ff6e5a" } }
caption: 3. The steps. The red pixels are where the line steps down one row. 3 steps, one between each two runs.
scale: 16
```

- A **run** is one flat piece: pixels sitting side by side **in the same row**. In the picture each colour is one run, and each run is 3 pixels long. This line has **4 runs**.
- A **step** is the move of one pixel down (or up) from the end of one run to the next row, where the next run begins. In the picture the red pixels are where you land after each step. This line has **3 steps**: one between each two runs.

So "a run of 3" means three pixels side by side, then one step. The length of the runs decides how steep the line looks: long runs make a flat line, short runs make a steeper one.

A perfectly horizontal or vertical line is a single run. That is the easiest line to draw and it is always clean.

## Ratios {#ratios}
When every run has the same length, the line has a **ratio**. A ratio compares the two things you just learned: the run and the step. It is written *pixels across : pixels down* (or up). A step always moves exactly **1 pixel**, so the second number is always 1, and only the first number, the run length, changes.

- Runs of 2 give a **2:1** line: 2 pixels across for every 1 down.
- Runs of 3 give **3:1**: 3 across for every 1 down.
- Runs of 1 give **1:1**: 1 across for every 1 down, the 45° diagonal.

**What if the line drops 2 pixels at once?** Then the pixels of the two runs would not touch. There would be an empty row between them, and the line would fall apart into separate pieces. A pixel line has to stay connected, so every step is exactly 1 pixel.

When a line needs to drop 2 pixels for every 1 across, it is simply **steeper than the diagonal**. You draw it with runs that go **down**: 2 pixels down, then a step of 1 pixel sideways. It is the same idea turned on its side, so that line is a steep 2:1 line. In general, a steep 3:1 line is 3 pixels down for every 1 sideways.

```figure
renderer: pixel-art
params: { art: ["xx....", "......", "..xx..", "......", "....xx"], palette: { x: "#f2d16b" } }
caption: Not a line: this drops 2 rows at a time, so the pieces do not touch. A step is never bigger than 1 pixel.
scale: 14
---
renderer: lines-figure
params: { runs: [2, 2, 2, 2], steep: true }
caption: A steep 2:1 line: runs of 2 going down, with a step of 1 pixel sideways. Connected, and steeper than the 45° diagonal.
scale: 14
```

The longer the run, the flatter the line. Roughly: 1:1 is 45°, 2:1 is about 27°, 3:1 about 18°, 4:1 about 14°. Here are four of them, each drawn with its own run length.

```figure
renderer: lines-figure
params: { ratio: 1, length: 12 }
caption: 1:1, runs of 1: 1 across for every 1 down. A 45° diagonal.
scale: 8
---
renderer: lines-figure
params: { ratio: 2, length: 12 }
caption: 2:1, runs of 2: 2 across for every 1 down. About 27°.
scale: 8
---
renderer: lines-figure
params: { ratio: 3, length: 12 }
caption: 3:1, runs of 3: 3 across for every 1 down. About 18°.
scale: 8
---
renderer: lines-figure
params: { ratio: 4, length: 12 }
caption: 4:1, runs of 4: 4 across for every 1 down. About 14°.
scale: 8
```

**Try it yourself.** Below is the **line playground**, a small interactive tool. Press a ratio button (1:1, 1.5:1, 2:1, 3:1 or 4:1) and the picture draws that line. Under the picture the **run lengths** are listed: read them and check that they match the ratio. The second row of buttons plants a mistake in the line. You will use those buttons in the next two sections.

```demo
widget: line-playground
params: { ratio: 2 }
```

Lines between those ratios are fine too. A line with runs 2, 3, 2, 3 has a ratio of 2.5:1. It still has a rhythm, because the pattern repeats. What matters is that the pattern is regular.

**Why alternate?** A run has to be a whole number of pixels, so a slope of 2.5 across for every 1 down cannot be drawn with equal runs. There are no half pixels. The straightest answer the grid allows is to alternate 2 and 3: two runs cover 5 pixels across for 2 steps, and 5 ÷ 2 = 2.5. Only the whole-number ratios (1:1, 2:1, 3:1…) give equal runs. Every other slope needs a pattern like this, spread as evenly as you can.

```figure
renderer: lines-figure
params: { runs: [2, 3, 2, 3, 2, 3] }
caption: Runs 2, 3, 2, 3, 2, 3: a ratio of 2.5:1. The pattern repeats, so it still reads as one straight line.
scale: 10
```

### How to work out the ratio of a mixed line {#mixed-ratio}
When the runs are not all equal, find the **smallest group of runs that repeats**, then:
1. Add up the pixels across in that group.
2. Count how many runs are in the group.
3. Divide: pixels across ÷ number of runs. The answer is the ratio, as "that many : 1".

Worked example. The runs go 2, 3, 2, 3, 2, 3, so the group that repeats is "2, 3".
- Pixels across: 2 + 3 = 5.
- Runs in the group: 2.
- 5 ÷ 2 = 2.5, so this is a **2.5:1** line.

```figure
renderer: pixel-art
params: { art: ["oo.............", "..ooo..........", ".....xx........", ".......xxx.....", "..........xx...", "............xxx"], palette: { x: "#f2d16b", o: "#ff6e5a" } }
caption: The red part is one repeat of the pattern: a run of 2 and a run of 3. That is 2 + 3 = 5 pixels across in 2 runs, and 5 ÷ 2 = 2.5.
scale: 12
```

More examples:
- Runs 3, 4, 3, 4: (3 + 4) ÷ 2 = 3.5, so a 3.5:1 line.
- Runs 2, 2, 3 repeating: (2 + 2 + 3) ÷ 3 = 7 ÷ 3, about 2.3:1.
- Equal runs are the same rule with a group of one: the group "3" gives 3 ÷ 1 = 3, so a 3:1 line.

Leave out the first and last run when you look for the pattern. They can be shorter, because the line starts or stops part-way through a run.

The first and last run of a line can be shorter than the rest: the line simply starts or stops part-way through a run.

## What a clean line looks like {#clean}
A clean line has all of these:
- one rhythm of runs from end to end (ends excepted)
- no extra pixels, so it is one pixel thick everywhere
- a start and end where you meant them to be

Draw lines at the ratios above while you learn. The angles that fall between are harder to draw cleanly, so use ratios for anything that matters, such as a roof edge, a sword blade or a platform.

## Jaggies {#jaggies}
A **jaggy** is a run that breaks the rhythm: one run much longer or shorter than its neighbours. On a 3:1 line, a run of 5 sticks out as a bulge and a run of 1 as a kink. At game size the line no longer looks straight, even though each pixel is placed neatly.

```figure
renderer: lines-figure
params: { runs: [3, 3, 3, 3, 3, 3] }
caption: Clean. Every run is 3.
scale: 8
---
renderer: lines-figure
params: { runs: [3, 3, 3, 5, 3, 3], markRun: 3 }
caption: A jaggy. The red run is 5 in a line of 3s, so the line bulges there.
scale: 8
---
renderer: lines-figure
params: { runs: [3, 3, 3, 1, 3, 3], markRun: 3 }
caption: Also a jaggy. A run of 1 makes a kink.
scale: 8
```

Here is the line playground again, with a jaggy already planted: it is the red run. Look at the run lengths under the picture. One number is different from the rest, and that is the jaggy. Press **Clean line** to see the same line without the mistake.

```demo
widget: line-playground
params: { ratio: 3, flaw: long }
```

How to fix one: count the runs, find the odd one, and move pixels along the line until it matches its neighbours. If the lengths cannot all match, spread the difference as evenly as you can (2, 3, 2, 3 rather than 2, 2, 2, 5).

## Doubles {#doubles}
A **double** is an extra pixel that sits at the inside of an **L-corner**, a spot where the line bends like the letter L. It touches one neighbour above or below and another beside it. Remove it and the line stays connected, so the pixel only adds weight: the line looks thicker in that spot.

```figure
renderer: lines-figure
params: { pixels: [[0,0],[1,0],[2,1],[3,1],[4,2],[5,2],[6,3],[7,3]] }
caption: A clean 2:1 line. Each pixel touches the next only at a corner or along a run.
scale: 10
---
renderer: lines-figure
params: { pixels: [[0,0],[1,0],[2,1],[3,1],[4,2],[5,2],[6,3],[7,3],[3,2]], mark: [[3,2]] }
caption: The red pixel is a double. It sits in the inside of an L-corner and makes the line look thicker there. Remove it and nothing is lost.
scale: 10
```

A **pixel-perfect** line, a 1-px line with no doubles, has none. Most editors can do this for you while you draw: in Aseprite (a popular pixel art editor) the pencil has a "Pixel-perfect" option in the bar above the canvas.

```figure
renderer: screenshot
params: { file: "aseprite/pencil-pixel-perfect.png", alt: "Aseprite's tool options bar with the Pixel-perfect box ticked" }
caption: Aseprite's tool options bar with Pixel-perfect ticked.
```

Turn it on for line work. Fills and thick strokes are different; there, L-corners are normal.

In the line playground below, a double is already planted: it is the red pixel. Press **Clean line** to remove it and compare the two.

```demo
widget: line-playground
params: { ratio: 2, flaw: double }
```

## Checklist {#checklist}
1. Count the runs. Is there one rhythm?
2. Look for L-corners. Remove any double.
3. Check at 1× zoom, which means the picture at its real size: one screen pixel for each pixel of art. If it reads as straight there, it is straight.
