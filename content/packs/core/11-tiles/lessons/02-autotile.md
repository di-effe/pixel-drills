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

```figure
renderer: pixel-art
params: { art: ["..........effffe............effffff", ".eeeeee...effffe...eeeeeee..effffff", ".effffe...effffe...effffff..effffff", ".effffe...effffe...effffff..effffff", ".effffe...effffe...effffff..effffff", ".effffe...effffe...effffff..effffff", ".eeeeee...eeeeee...eeeeeee..eeeeeee", "...................................", "...................................", "..........effffe............effffff", ".eeeeee...effffe...eeeeeee..effffff", ".effffe...effffe...effffff..effffff", ".effffe...effffe...effffff..effffff", ".effffe...effffe...effffff..effffff", ".effffe...effffe...effffff..effffff", ".effffe...effffe...effffff..effffff", ".effffe...effffe...effffff..effffff", "...................................", ".........ffffffe...........ffffffff", "eeeeeee..ffffffe..eeeeeeee.ffffffff", "ffffffe..ffffffe..ffffffff.ffffffff", "ffffffe..ffffffe..ffffffff.ffffffff", "ffffffe..ffffffe..ffffffff.ffffffff", "ffffffe..ffffffe..ffffffff.ffffffff", "eeeeeee..eeeeeee..eeeeeeee.eeeeeeee", "...................................", "...................................", ".........ffffffe...........ffffffff", "eeeeeee..ffffffe..eeeeeeee.ffffffff", "ffffffe..ffffffe..ffffffff.ffffffff", "ffffffe..ffffffe..ffffffff.ffffffff", "ffffffe..ffffffe..ffffffff.ffffffff", "ffffffe..ffffffe..ffffffff.ffffffff", "ffffffe..ffffffe..ffffffff.ffffffff", "ffffffe..ffffffe..ffffffff.ffffffff"], palette: { f: "#6a8a4a", e: "#3a5a2a" } }
caption: The 16-tile set: one tile for every combination of "same terrain" on the four sides. The plain fill is at the bottom right. Where a tile has a dark edge, that side borders a different terrain; where it has none, the neighbour is the same terrain, so that side is left open.
scale: 7
```

## Terrain transitions {#transitions}
A transition tile joins two terrains, such as grass to dirt. It has a ragged border so the change looks natural.
- **Share colours.** Use one colour from each terrain in the border, so the join does not look pasted.
- **Vary the border.** A perfectly straight edge looks artificial. Add a few pixels of one terrain reaching into the other.
- **Keep one detail scale.** Blades, grains and cracks must be the same size on both sides of the join.

```figure
renderer: pixel-art
params: { art: ["gggggggggggggggg", "gggggggggggggggg", "gggggggggggggggg", "dddddddddddddddd", "dddddddddddddddd", "dddddddddddddddd", "dddddddddddddddd"], palette: { g: "#5a9a4a", d: "#8a5a36" } }
caption: A straight border: it looks artificial.
scale: 9
---
renderer: pixel-art
params: { art: ["gggggggggggggggg", "gggggggggggggggg", "gggdgggggggdgggg", "ggdddgggdgdddggg", "dddddddddddddddd", "dddddddddddddddd", "dddddddddddddddd"], palette: { g: "#5a9a4a", d: "#8a5a36" } }
caption: A ragged border, with a few pixels of dirt reaching up into the grass: it looks natural.
scale: 9
```

## Top-down and side views {#views}
- **Top-down** tiles show the ground from above. Walls are shown by their top only, or by a face drawn on the tile below.
- **Side-view** tiles show the front. Gravity gives the picture a top and a bottom: grass on top, soil below, sky above.
- **Do not mix.** A side-view tree on a top-down floor breaks the scene. Pick one view for the whole map and keep to it (see the views module later).
- **Light stays consistent.** Highlights and shadows on every tile come from the same direction as the rest of the game.

```figure
renderer: crate
params: { view: top-down }
caption: Top-down: you see the top of things.
scale: 6
---
renderer: crate
params: { view: side }
caption: Side view: you see the front, with a top and a bottom.
scale: 6
```
