---
id: drawing
title: Drawing boxes in each view
---
## A crate in each view {#drawing}
A crate is the best practice object: it is a box, so it shows exactly what each view does.
- **Side view**: a square, shaded with one flat colour or a gentle gradient. Add planks as lines.
- **Top-down**: a square. Add a pattern (planks, an X brace) so it does not read as a plain floor tile.
- **Three-quarter**: the front rectangle and a top rectangle half as tall. The top is the lightest face.
- **Isometric**: build the rhombus top first, then drop the left and right faces from its edges.

```figure
renderer: crate
params: { view: side }
caption: Side view.
scale: 5
---
renderer: crate
params: { view: top-down }
caption: Top-down.
scale: 5
---
renderer: crate
params: { view: three-quarter }
caption: Three-quarter: the top is the lightest face.
scale: 5
---
renderer: crate
params: { view: isometric }
caption: Isometric: top lightest, left medium, right darkest, for a light from the top left.
scale: 5
```

## Light and faces {#light}
In every view the light must be consistent across faces.
- The face that points toward the light is the lightest, the face pointing away is the darkest.
- In isometric, top is lightest, left is medium, right is darkest (for a light from the top left).
- Keep the same light in all the objects of a scene, in all views.

## Scale and size {#scale}
- Keep **one pixel size** in the whole scene.
- A tile in three-quarter view is often a square, but the sprites standing on it are taller than they are wide.
- In isometric, a tile is twice as wide as it is tall (for example 32x16).

```figure
renderer: pixel-art
params: { art: ["...............tt...............", ".............tttttt.............", "...........tttttttttt...........", ".........tttttttttttttt.........", ".......tttttttttttttttttt.......", ".....tttttttttttttttttttttt.....", "...tttttttttttttttttttttttttt...", ".tttttttttttttttttttttttttttttt.", ".tttttttttttttttttttttttttttttt.", "...tttttttttttttttttttttttttt...", ".....tttttttttttttttttttttt.....", ".......tttttttttttttttttt.......", ".........tttttttttttttt.........", "...........tttttttttt...........", ".............tttttt.............", "...............tt..............."], palette: { t: "#8fb86a" }, pad: 1 }
caption: An isometric floor tile: 32 px wide, 16 px tall, with 2:1 edges.
scale: 7
```
