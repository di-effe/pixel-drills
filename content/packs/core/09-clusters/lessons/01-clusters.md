---
id: clusters
title: Clusters and orphans
---
A **cluster** is a group of same-coloured pixels that touch by their sides. Pixel art is built from clusters, not from single pixels. Clean clusters have a readable shape. Noise has none.

## Clean clusters {#clusters}
Each colour patch should be a deliberate shape: a highlight blob, a band of shadow, a rivet (a small round metal stud). Good clusters are compact, have a clear outline, and are big enough to read at 1x. Ragged edges, one-pixel holes and thin bridges between clusters make them look dirty. Before adding a pixel, ask which cluster it belongs to.

```figure
renderer: clusters
params: { kind: clean, w: 16, h: 16, count: 5, seed: 3 }
caption: Clean clusters: compact shapes you can read.
scale: 8
---
renderer: clusters
params: { kind: noise, w: 16, h: 16, count: 5, seed: 3 }
caption: Noise: the same number of light pixels, scattered. No shapes.
scale: 8
```

## Orphan pixels {#orphans}
An **orphan pixel** is a pixel whose colour differs from all eight neighbours, corners included. It joins no cluster, so it reads as noise. Remove it, or grow it into a cluster of at least three pixels. Some orphans are intended, such as a star in a night sky, a spark or an eye highlight. Mark them as a choice, not an accident.

```figure
renderer: pixel-art
params: { art: ["..........", ".xxx......", ".xxx...o..", ".xx.......", ".........."], palette: { x: "#f2d16b", o: "#ff6e5a", y: "#8fd0ff" } }
caption: The red pixel is an orphan: it differs from all eight neighbours. Remove it or grow it into a cluster of three or more.
scale: 12
---
renderer: pixel-art
params: { art: ["x....", ".x...", "..x.."], palette: { x: "#f2d16b", o: "#ff6e5a", y: "#8fd0ff" } }
caption: Diagonal contact does not make a cluster. These three pixels are three clusters.
scale: 12
```

Diagonal contact does not make a cluster. Two pixels that touch only at a corner form two clusters, and each of them is still a weak shape. Check by **4-connectivity**: count only the neighbours on a side (up, down, left, right), not the corners. A pixel with no side neighbour of its own colour is a one-pixel cluster. (An orphan is stricter: it has no same-coloured neighbour even at a corner. So a pixel touching another only diagonally is not an orphan, but it is still a weak one-pixel cluster.)

```figure
renderer: pixel-art
params: { art: [".xxxx.", "xxxxxx", "xxxxxx", "xxxxxx", ".xxxx."], palette: { x: "#f2d16b", o: "#ff6e5a", y: "#8fd0ff" } }
caption: A clean cluster: compact, with a clear edge.
scale: 14
---
renderer: pixel-art
params: { art: [".xxxx.", "xxxxxx", "xxoxxx", "xxxxxx", ".xxxx."], palette: { x: "#f2d16b", o: "#ff6e5a", y: "#8fd0ff" } }
caption: A one-pixel hole (red) inside. It reads as a mistake.
scale: 14
---
renderer: pixel-art
params: { art: [".xxxx..", "xxxxxx.", "xxxxxxo", "xxxxxx.", ".xxxx.."], palette: { x: "#f2d16b", o: "#ff6e5a", y: "#8fd0ff" } }
caption: A bump on the edge (red). The edge looks ragged.
scale: 14
---
renderer: pixel-art
params: { art: ["xxx.xxx", "xxxoxxx", "xxx.xxx"], palette: { x: "#f2d16b", o: "#ff6e5a", y: "#8fd0ff" } }
caption: A thin bridge (red) joins two clusters into one odd shape.
scale: 14
```
