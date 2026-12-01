---
id: curves-and-weight
title: Curves and line weight
---
Straight lines have one rhythm. Curves have a rhythm that changes, and the change has to be smooth.

## Curves {#curves}
Think of a curve as a line whose angle keeps changing. Its runs change with it. Start at the flat top of a circle: the runs are long. As the curve turns downward the runs get shorter, until they are 1 pixel at the 45° point. Past that the line is steeper than diagonal, so the long stretches now run vertically, and they grow again.

A smooth quarter arc might read 6, 3, 2, 1, 1, 2, 3 (long runs, short runs, then long vertical runs). The lengths fall and rise **steadily**.

The classic mistake is a stretch that jumps back: 3, 1, 3 in the middle of a curve. The eye sees a bump or a flat spot. The rule is simple: along a curve the run lengths should only get shorter, then only get longer, and the turn should happen once.

How to fix a bump:
- Find the stretch that breaks the sequence.
- Shift it so the lengths change by one step at a time.
- Re-check by drawing the curve again at a larger size if the shape is too small to read.

## Line weight {#weight}
Line weight is how thick the line is. In pixel art you mostly choose between 1 px and 2 px. A 1-px line is crisp and is the default for outlines on small sprites. A 2-px line is bolder and reads better on large shapes or at a distance.

Keep the weight **consistent** inside one picture. A sprite with a 1-px outline on the head and a 2-px outline on the legs looks like two different drawings.

You can break the rule on purpose:
- thicker lines on the shadow side of a form, to suggest weight
- a thin line for inner details and a thicker line for the silhouette
- tapering a line toward its end

Do it as a choice, and make it the same way everywhere. Later, anti-aliasing will give you more ways to soften or taper lines; for now, practise keeping weight even.
