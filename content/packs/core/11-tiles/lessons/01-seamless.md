---
id: seamless
title: Seamless tiles and repetition
---
A tile is a small image the game repeats to fill a floor, a wall or a sky. Common sizes are 16x16 and 32x32. The tile is drawn once and shown hundreds of times, so every flaw is repeated too.

## Seamless edges {#seams}
A tile is **seamless** when its right edge continues into its left edge, and its bottom edge into its top edge. The game puts the tile next to itself, so the last column meets the first column.
- **Draw with wrapping on.** Aseprite has a tiled mode. Anything that leaves one edge comes back on the opposite edge, so you can see the join while you draw.
- **Check a 3x3 repeat.** One tile hides its own seams (the places where copies join badly). Nine tiles show them: a visible line, a cut-off shape or a colour jump at the border.
- **Shapes cross edges.** A stone or a tuft of grass that touches the edge must continue on the other side with the same colours.
- **Do not outline the tile.** A dark border around the whole tile turns into a grid of lines when repeated. Outlines belong around objects inside the tile.

```figure
renderer: pixel-art
params: { art: ["xxfffffx", "xffffffx", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "xffffffx", "xxffffxx"], palette: { f: "#4a6a3a", x: "#e6e0a0" }, pad: 0 }
caption: One tile: a stone is split across its four corners.
scale: 12
---
renderer: pixel-art
params: { art: ["xxfffffx", "xffffffx", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "xffffffx", "xxffffxx"], palette: { f: "#4a6a3a", x: "#e6e0a0" }, pad: 0, repeat: [3, 3] }
caption: Repeated 3x3: where the tiles meet, the pieces join into whole stones.
scale: 6
```

```figure
renderer: tile-repeat
params: { seed: 4, n: 10, seam: false, repeat: [3, 3] }
caption: A 3x3 repeat of a seamless tile: no line, no cut-off shapes.
scale: 5
---
renderer: tile-repeat
params: { seed: 4, n: 10, seam: true, repeat: [3, 3] }
caption: The same tile with a border on its last row and column. Repeated, it turns into a grid of lines.
scale: 5
```

## Breaking repetition {#repetition}
Even a seamless tile shows its pattern when it repeats, because the eye spots a mark that comes back at a regular distance.
- **Many small marks beat one big mark.** A single large stone or flower repeats like a stamp. Small, scattered marks are harder to spot.
- **Keep the contrast low.** Strong accents draw the eye and make the grid obvious. Keep the base calm and put details in a close value.
- **Make variants.** Draw two to four versions of the same tile with the marks moved. The game picks them at random or by a noise pattern.
- **Decals.** A separate sprite (a crack, a flower, a puddle) placed on top at random positions breaks the pattern without a new tile.

```figure
renderer: pixel-art
params: { art: ["ffffffff", "ffffffff", "ffxxxxff", "ffxxxxff", "ffxxxxff", "ffxxxxff", "ffffffff", "ffffffff"], palette: { f: "#4a6a3a", x: "#e6e0a0" }, pad: 0, repeat: [4, 4] }
caption: One big mark per tile: it repeats like a stamp.
scale: 5
---
renderer: pixel-art
params: { art: ["ffffffff", "fxffffff", "fffffxff", "ffffffff", "ffffxfff", "ffxfffff", "ffffffxf", "ffffffff"], palette: { f: "#4a6a3a", x: "#e6e0a0" }, pad: 0, repeat: [4, 4] }
caption: Several small marks: the repeat is much harder to see.
scale: 5
```
