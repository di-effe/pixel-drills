---
id: manual-aa
title: Manual anti-aliasing
---
**Anti-aliasing** (AA) softens the stair-steps of a diagonal or curved edge by adding pixels of an in-between colour. In pixel art you do it by hand, one pixel at a time, because automatic tools blur and add too many colours.

## What AA does {#manual}
A diagonal or curved edge made of square pixels shows steps. At a step, one run of pixels ends and the next begins one row over. Manual AA puts a pixel of an **in-between colour** into the notch of that step, a colour between the shape and what is behind it. The eye reads the edge as smoother, because the step is now two small steps instead of one big one.

A simple recipe for a shape on a flat background:
1. Find each stair-step notch: a background pixel that has shape on one horizontal side and one vertical side.
2. Fill it with a colour halfway between the shape and the background.
3. Stop. Do not touch the straight runs.

For long shallow edges, one colour is usually enough. For large, slow curves you may add a second, lighter colour on the longest runs. Keep the number of AA colours small, because every extra colour costs palette space.

## Doing it too much {#overdone}
AA has three common faults:
- **Over-done AA (blur).** A soft halo all around the shape, many in-between colours. The edge loses its crispness, and the sprite looks smudged.
- **Wrong colour.** The AA pixels are not between the shape and the background, so they read as noise, not as a smoother edge.
- **Inconsistent AA.** Some notches are smoothed and some are left bare, so the edge looks accidental.

A good check is to view the sprite at 1x. If you can see the AA pixels as separate dots, they are too strong or the wrong colour. If you cannot tell they are there, but the edge feels smooth, they are right.
