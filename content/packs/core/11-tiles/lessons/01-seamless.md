---
id: seamless
title: Seamless tiles and repetition
---
A tile is a small image the game repeats to fill a floor, a wall or a sky. Common sizes are 16x16 and 32x32. The tile is drawn once and shown hundreds of times, so every flaw is repeated too.

## Seamless edges {#seams}
A tile is **seamless** when its right edge continues into its left edge, and its bottom edge into its top edge. The game puts the tile next to itself, so the last column meets the first column.
- **Draw with wrapping on.** Aseprite has a tiled mode. Anything that leaves one edge comes back on the opposite edge, so you can see the join while you draw.
- **Check a 3x3 repeat.** One tile hides its own seams. Nine tiles show them: a visible line, a cut-off shape or a colour jump at the border.
- **Shapes cross edges.** A stone or a tuft of grass that touches the edge must continue on the other side with the same colours.
- **Do not outline the tile.** A dark border around the whole tile turns into a grid of lines when repeated. Outlines belong around objects inside the tile.

## Breaking repetition {#repetition}
Even a seamless tile shows its pattern when it repeats, because the eye spots a mark that comes back at a regular distance.
- **Many small marks beat one big mark.** A single large stone or flower repeats like a stamp. Small, scattered marks are harder to spot.
- **Keep the contrast low.** Strong accents draw the eye and make the grid obvious. Keep the base calm and put details in a close value.
- **Make variants.** Draw two to four versions of the same tile with the marks moved. The game picks them at random or by a noise pattern.
- **Decals.** A separate sprite (a crack, a flower, a puddle) placed on top at random positions breaks the pattern without a new tile.
