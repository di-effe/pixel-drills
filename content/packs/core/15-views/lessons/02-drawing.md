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

## Light and faces {#light}
In every view the light must be consistent across faces.
- The face that points toward the light is the lightest, the face pointing away is the darkest.
- In isometric, top is lightest, left is medium, right is darkest (for a light from the top left).
- Keep the same light in all the objects of a scene, in all views.

## Scale and size {#scale}
- Keep **one pixel size** in the whole scene.
- A tile in three-quarter view is often a square, but the sprites standing on it are taller than they are wide.
- In isometric, a tile is twice as wide as it is tall (for example 32x16).
