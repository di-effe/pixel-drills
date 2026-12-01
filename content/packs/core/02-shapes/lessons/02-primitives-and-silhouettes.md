---
id: primitives-and-silhouettes
title: Primitives and silhouettes
---
Before shading, outlines or colour, an object has to be the right shape. This page is about building that shape and testing it.

## Primitives {#primitives}
Almost every object can be broken into **primitives**: circles, rectangles and triangles. A tree is a circle on a rectangle. A house is a rectangle under a triangle. A snowman is three circles. A potion is a circle, a narrow rectangle and a small cork.

Work from the largest primitive to the smallest. Get the big shapes and their proportions right first, then add the small ones. Details placed on a weak base shape never rescue it.

Mix primitive types in one object. A shape built only from circles looks soft and bland; a circle next to a straight edge or a point gives contrast, and contrast is what makes a shape interesting.

## Silhouette {#silhouette}
The **silhouette** is the object's outline filled with one flat colour. It is the first thing a player sees, and at 16×16 it is almost the only thing. If the silhouette is unclear, no amount of shading will fix it.

Test it early. Fill the sprite with a single colour (or view it as pure black) and ask: can I still tell what it is? Can I tell it apart from the other objects in the game?

How to strengthen a silhouette:
- **Exaggerate** the feature that defines the object: a long blade, a tall hat, big ears.
- **Keep gaps** between parts that should read separately. An arm pressed against the body merges with it; leave a pixel of space.
- **Make objects different**. Two enemies with the same silhouette are hard to tell apart in play.
- **Check at 1×**, at the size the player sees. A detail that disappears there is not part of the silhouette.
