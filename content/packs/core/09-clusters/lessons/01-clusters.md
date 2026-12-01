---
id: clusters
title: Clusters and orphans
---
A **cluster** is a group of same-coloured pixels that touch by their sides. Pixel art is built from clusters, not from single pixels. Clean clusters have a readable shape. Noise has none.

## Clean clusters {#clusters}
Each colour patch should be a deliberate shape: a highlight blob, a band of shadow, a rivet. Good clusters are compact, have a clear outline, and are big enough to read at 1x. Ragged edges, one-pixel holes and thin bridges between clusters make them look dirty. Before adding a pixel, ask which cluster it belongs to.

## Orphan pixels {#orphans}
An **orphan pixel** is a pixel whose colour differs from all eight neighbours, corners included. It joins no cluster, so it reads as noise. Remove it, or grow it into a cluster of at least three pixels. Some orphans are intended, such as a star in a night sky, a spark or an eye highlight. Mark them as a choice, not an accident.

Diagonal contact does not make a cluster. Two pixels that touch only at a corner form two clusters, and each of them is still a weak shape. Check by 4-connectivity: a pixel needs a neighbour on a side.
