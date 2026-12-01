---
id: clean-outlines
title: Clean outlines and inner lines
---
A good outline is boring: one pixel thick, with no lumps. Most outline problems are the same ones you met in the Lines module.

## Doubles in outlines {#doubles}
Where an outline steps diagonally, each pixel should touch the next only at a corner. A pixel that also touches a neighbour straight above or beside it forms an L-corner: a **double**. The outline looks two pixels thick at that spot.

The fix is to remove the corner pixel. The pixels on either side still touch diagonally, so the outline stays closed. Most editors have a pixel-perfect pencil mode that removes doubles as you draw.

To find doubles, follow the outline slowly at high zoom. Then check at 1×: a double often shows up there as a dark lump on the edge.

## Inner lines {#inner}
**Inner lines** are lines inside the outline that separate parts: an arm from a torso, a sleeve from a hand, a lid from a box. They tell the eye where one form ends and the next begins.

Rules of thumb:
- Make inner lines **lighter** (closer to the fill) than the outer outline. The outer outline is the loudest line; inner lines are quieter.
- Use inner lines only where two forms overlap. If a change of colour already separates two parts, the line may not be needed.
- Do not add many. Too many lines make a small sprite look busy and flatten its volume.

## Outline colour {#colour}
Pick an outline darker than the fill it surrounds. If the outline is lighter than the fill, the shape reads as inside-out. For a coloured outline, take the darkest colour of the sprite's ramp, which already has the hue shift. For a black outline, near-black with a slight tint blends better than pure black.
