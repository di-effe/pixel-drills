---
id: runs
title: Runs, ratios and clean lines
---
A line in pixel art is not drawn; it is counted. The eye reads a line as straight when the pixels step along it with one steady rhythm. Learn to see that rhythm and you can spot a bad line at a glance.

## Runs {#runs}
Take a shallow line. It travels along the x axis, and every so often it steps one pixel up or down. The stretch of pixels between two steps is a **run**. A run of 3 means three pixels side by side, then one step.

A perfectly horizontal or vertical line is a single run. That is the easiest line to draw and it is always clean.

## Ratios {#ratios}
When every run has the same length, the line has a **ratio**: run length to step. Runs of 2 give a 2:1 line, runs of 3 give 3:1, and runs of 1 give 1:1, the 45° diagonal.

The longer the run, the flatter the line. Roughly: 1:1 is 45°, 2:1 is about 27°, 3:1 about 18°, 4:1 about 14°. Pick one of the ratios below and read the run lengths under the picture.

```demo
widget: line-playground
params: { ratio: 2 }
```

Lines between those ratios are fine too. A line with runs 2, 3, 2, 3 has a ratio of 2.5:1. It still has a rhythm, because the pattern repeats. What matters is that the pattern is regular.

The first and last run of a line can be shorter than the rest: the line simply starts or stops part-way through a run.

## What a clean line looks like {#clean}
A clean line has all of these:
- one rhythm of runs from end to end (ends excepted)
- no extra pixels, so it is one pixel thick everywhere
- a start and end where you meant them to be

Draw lines at the ratios above while you learn. The angles that fall between are harder to draw cleanly, so use ratios for anything that matters, such as a roof edge, a sword blade or a platform.

## Jaggies {#jaggies}
A **jaggy** is a run that breaks the rhythm: one run much longer or shorter than its neighbours. On a 3:1 line, a run of 5 sticks out as a bulge and a run of 1 as a kink. At game size the line no longer looks straight, even though each pixel is placed neatly.

Use the playground above: choose "Plant a jaggy" and compare the run list with the clean one. The odd number shows up in the run list as well as to the eye.

How to fix one: count the runs, find the odd one, and move pixels along the line until it matches its neighbours. If the lengths cannot all match, spread the difference as evenly as you can (2, 3, 2, 3 rather than 2, 2, 2, 5).

## Doubles {#doubles}
A **double** is an extra pixel that sits at the inside of an L-corner. It touches one neighbour above or below and another beside it. Remove it and the line stays connected, so the pixel only adds weight: the line looks thicker in that spot.

A pixel-perfect 1-px line has none. Most editors can do this for you while you draw: in Aseprite the pencil has a "Pixel-perfect" option. Turn it on for line work. Fills and thick strokes are different; there, L-corners are normal.

Choose "Plant a double" in the playground to see one.

## Checklist {#checklist}
1. Count the runs. Is there one rhythm?
2. Look for L-corners. Remove any double.
3. Check at 1× zoom. If it reads as straight there, it is straight.
