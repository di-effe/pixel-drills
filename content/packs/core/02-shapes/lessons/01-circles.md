---
id: circles
title: Clean circles
---
A circle is the first shape that cannot be drawn with one steady rhythm. Straight lines have one run length. A circle needs the run lengths to change all the way round, and to change the same way on every side.

## Circles {#circles}
Think of a pixel circle as a square with its corners trimmed. A 6 px circle is six rows wide: 4, 6, 6, 6, 6, 4 pixels. An 8 px circle is 4, 6, 8, 8, 8, 8, 6, 4. The corners lose the most, and the loss shrinks in steady steps toward the middle of each side.

Look at one quarter of the edge. At the top it runs flat for a long stretch. Then the runs get shorter until the edge climbs one pixel per pixel at 45°. After that the steps are mostly vertical, and the vertical runs get longer again. This is the quarter arc from the Lines module. A circle is four quarter arcs joined at the top, bottom, left and right.

## Symmetry {#symmetry}
A clean circle is symmetric left to right and top to bottom. Every edge pixel has a partner in the mirror position on the other three sides. That gives you the fastest check there is: find a pixel with no partner. It is either a bump (an extra pixel) or a dent (a missing one).

The fastest way to draw one is to draw a single quarter and mirror it twice. Most editors have a symmetry mode that does this while you draw.

## Even and odd sizes {#sizes}
An odd diameter (5, 7, 9) has one centre pixel and one pixel at the middle of each side. An even diameter (4, 6, 8) has its centre between pixels, so the middle of each side is two pixels wide. Both are fine. Pick the size first, then build the circle to that size.

Small circles have only a few good versions. At some sizes more than one outline is acceptable, and artists argue about which is nicest. The drills use the one where a pixel is filled when its centre lies inside the ideal circle. If you disagree at a given size, that is a style choice, as long as the circle is symmetric and the steps change in one direction.

## The usual flaws {#flaws}
- **Too square.** Corners trimmed too little. The sides look flat and the shape reads as a rounded box.
- **Too pointed.** Corners trimmed too much. The shape drifts toward a diamond.
- **A bump or a dent.** One pixel that breaks the symmetry. The eye finds it at once.
- **Mixed scales.** Doubling a small circle to get a big one gives 2 px steps. Redraw it at the new size so the steps stay 1 px.

Ellipses follow the same rules: symmetric on both axes, steps that change in one direction. Only the two axes have different lengths.
