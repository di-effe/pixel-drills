---
id: circles
title: Clean circles
---
A circle is the first shape that cannot be drawn with one steady rhythm. Straight lines have one run length. A circle needs the run lengths to change all the way round, and to change the same way on every side.

## Circles {#circles}
Think of a pixel circle as a square with its corners trimmed. A 6 px circle is six rows wide: 4, 6, 6, 6, 6, 4 pixels. An 8 px circle is 4, 6, 8, 8, 8, 8, 6, 4. The corners lose the most, and the loss shrinks in steady steps toward the middle of each side.

```figure
renderer: lines-figure
params: { disc: 4 }
caption: 4 px: rows of 2, 4, 4, 2.
scale: 12
---
renderer: lines-figure
params: { disc: 6 }
caption: 6 px: rows of 4, 6, 6, 6, 6, 4.
scale: 12
---
renderer: lines-figure
params: { disc: 8 }
caption: 8 px: rows of 4, 6, 8, 8, 8, 8, 6, 4.
scale: 12
```

Look at one quarter of the edge. At the top it runs flat for a long stretch. Then the runs get shorter until the edge climbs one pixel per pixel at 45°. After that the steps are mostly vertical, and the vertical runs get longer again. This is the quarter arc from the Lines module. A circle is four quarter arcs joined at the top, bottom, left and right.

```figure
renderer: lines-figure
params: { art: ["....xxcc....", "..xxxxcccc..", ".xxxxxccccc.", ".xxxxxccccc.", "xxxxxxcccccc", "xxxxxxcccccc", "cccccccccccc", "cccccccccccc", ".cccccccccc.", ".cccccccccc.", "..cccccccc..", "....cccc...."] }
caption: One quarter (bright) is the whole shape: mirror it left-right and top-bottom and you have the circle.
scale: 12
```

## Symmetry {#symmetry}
A clean circle is **symmetric**: its left half is the mirror image of its right half, and its top half the mirror image of its bottom half. Every edge pixel has a partner in the mirror position on the other three sides. That gives you the fastest check there is: find a pixel with no partner. It is either a bump (an extra pixel) or a dent (a missing one).

```figure
renderer: lines-figure
params: { disc: 10 }
caption: Clean: every edge pixel has a partner on the other three sides.
scale: 10
---
renderer: lines-figure
params: { disc: 10, mark: [[7, -1]] }
caption: A bump. The red pixel has no mirror partner.
scale: 10
---
renderer: lines-figure
params: { disc: 10, minus: [[4, 0]], mark: [[4, 0]] }
caption: A dent. The red pixel is where one is missing.
scale: 10
```

The fastest way to draw one is to draw a single quarter and mirror it twice. Most editors have a symmetry mode that does this while you draw. In Aseprite choose View > Symmetry Options. A row of symmetry buttons appears in the bar above the canvas; turn on the first two (they mirror left-right and top-bottom); then every stroke you draw in one quarter is mirrored into the other three.

```figure
renderer: screenshot
params: { file: "aseprite/symmetry-buttons.png", alt: "The row of symmetry buttons that appears in Aseprite's bar above the canvas" }
caption: The symmetry buttons, shown by View > Symmetry Options. Hover a button to see what it does.
```

## Even and odd sizes {#sizes}
The **diameter** is the width of the circle across its middle. An odd diameter (5, 7, 9) has one centre pixel and one pixel at the middle of each side. An even diameter (4, 6, 8) has its centre between pixels, so the middle of each side is two pixels wide. Both are fine. Pick the size first, then build the circle to that size.

```figure
renderer: lines-figure
params: { disc: 7 }
caption: Odd (7): one centre pixel, and one pixel in the middle of each side.
scale: 12
---
renderer: lines-figure
params: { disc: 8 }
caption: Even (8): the centre is between pixels, so each side is two pixels wide in the middle.
scale: 12
```

Small circles have only a few good versions. At some sizes more than one outline is acceptable, and artists argue about which is nicest. The drills use the one where a pixel is filled when its centre lies inside the ideal circle. If you disagree at a given size, that is a style choice, as long as the circle is symmetric and the steps change in one direction.

## The usual flaws {#flaws}
- **Too square.** Corners trimmed too little. The sides look flat and the shape reads as a rounded box.


- **Too pointed.** Corners trimmed too much. The shape drifts toward a diamond.
- **A bump or a dent.** One pixel that breaks the symmetry. The eye finds it at once.
- **Mixed scales.** Doubling a small circle to get a big one gives 2 px steps. Redraw it at the new size so the steps stay 1 px.


```figure
renderer: lines-figure
params: { disc: 12, exponent: 3 }
caption: Too square: the corners are barely trimmed.
scale: 9
---
renderer: lines-figure
params: { disc: 12 }
caption: Clean.
scale: 9
---
renderer: lines-figure
params: { disc: 12, exponent: 1.5 }
caption: Too pointed: it drifts toward a diamond.
scale: 9
```

```figure
renderer: lines-figure
params: { art: ["....xxxxxxxx....", "....xxxxxxxx....", "..xxxxxxxxxxxx..", "..xxxxxxxxxxxx..", "xxxxxxxxxxxxxxxx", "xxxxxxxxxxxxxxxx", "xxxxxxxxxxxxxxxx", "xxxxxxxxxxxxxxxx", "xxxxxxxxxxxxxxxx", "xxxxxxxxxxxxxxxx", "xxxxxxxxxxxxxxxx", "xxxxxxxxxxxxxxxx", "..xxxxxxxxxxxx..", "..xxxxxxxxxxxx..", "....xxxxxxxx....", "....xxxxxxxx...."] }
caption: Doubling an 8 px circle to get 16 px: every step is now 2 px, so it looks blocky.
scale: 9
---
renderer: lines-figure
params: { disc: 16 }
caption: Redrawn at 16 px: the steps are 1 px again.
scale: 9
```

An **ellipse** is a circle stretched in one direction, like an egg lying on its side. Ellipses follow the same rules: symmetric on both axes, steps that change in one direction. Only the two axes have different lengths.
