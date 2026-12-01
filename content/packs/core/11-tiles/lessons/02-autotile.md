---
id: autotile
title: Autotiles, transitions and views
---
## Autotiles {#autotile}
Terrain such as a wall, a cliff or a patch of water has edges and corners. An **autotile** set holds a tile for each case, and the game picks the right one from the neighbours.
- **The 16-tile set** looks only at the four sides (up, right, down, left). Each side is either the same terrain or not, so there are 2x2x2x2 = 16 tiles.
- **The 47-tile (blob) set** also looks at the four corners, so inner corners are drawn correctly. It needs more tiles, and more drawing.
- **Edges must match.** Where two tiles meet, the pixels on both sides of the border must agree. Draw the edge once and reuse it.
- **Draw the base first.** Make the plain fill tile, then cut the borders and corners out of it, so every tile shares the same colours.

## Terrain transitions {#transitions}
A transition tile joins two terrains, such as grass to dirt. It has a ragged border so the change looks natural.
- **Share colours.** Use one colour from each terrain in the border, so the join does not look pasted.
- **Vary the border.** A perfectly straight edge looks artificial. Add a few pixels of one terrain reaching into the other.
- **Keep one detail scale.** Blades, grains and cracks must be the same size on both sides of the join.

## Top-down and side views {#views}
- **Top-down** tiles show the ground from above. Walls are shown by their top only, or by a face drawn on the tile below.
- **Side-view** tiles show the front. Gravity gives the picture a top and a bottom: grass on top, soil below, sky above.
- **Do not mix.** A side-view tree on a top-down floor breaks the scene. Pick one view for the whole map and keep to it (see the views module later).
- **Light stays consistent.** Highlights and shadows on every tile come from the same direction as the rest of the game.
