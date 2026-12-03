---
id: materials
title: Noise control and materials
---
Texture is clusters with a purpose. The skill is controlling how much of it you add.

## Noise control {#noise}
Random speckle is the quickest way to look textured and the quickest way to look dirty. Noise is pixels with no pattern: clumps, gaps and orphans. A controlled texture repeats a few cluster shapes with some variety in size and spacing (how far apart the marks are), and keeps the contrast low enough not to fight with the form. Rule of thumb: texture should be quieter than the shape it sits on. If the texture is the first thing you see, reduce its contrast or its density.

```figure
renderer: clusters
params: { kind: speckle, w: 16, h: 16, count: 4, strays: 8, seed: 6 }
caption: Random speckle: orphans everywhere. It looks dirty.
scale: 8
---
renderer: material
params: { id: wood }
caption: A controlled texture: a few repeated grain shapes.
scale: 8
```

## Materials {#materials}
A material reads from the shape of its marks, and then from colour.
- **Wood:** long thin grain lines running one way, with uneven lengths.
- **Brick and stone blocks:** a regular grid of mortar lines (the gaps between the blocks); each row is shifted half a block from the row above.
- **Grass and foliage (leaves):** short upright blades or leaf-shaped clumps, with lighter tips.
- **Water:** short, staggered horizontal ripples, light on a darker base.
- **Metal:** high contrast, a sharp highlight and flat, smooth areas with little texture.

```figure
renderer: material
params: { id: wood }
caption: Wood: long thin grain lines, uneven lengths.
scale: 8
---
renderer: material
params: { id: brick }
caption: Brick: a grid of mortar lines, each row shifted by half a block.
scale: 8
---
renderer: material
params: { id: grass }
caption: Grass: short upright blades with lighter tips.
scale: 8
---
renderer: material
params: { id: water }
caption: Water: short staggered horizontal ripples.
scale: 8
---
renderer: pixel-art
params: { art: [".dddddddddddddd.", "dmmmmmmmmmmmmmmd", "dmmhhmmmmmmmmmmd", "dmmhhhmmmmmmmmmd", "dmmmhhhmmmmmmmmd", "dmmmmhhmmmmmmmmd", "dmmmmmmmmmmmmmmd", "dmmmmmmmmmmmmmmd", "dmmmmmmmmmmmmmmd", "dmmmmmmmmmmmmmmd", "dmmmmmmmmmmmmmmd", ".dddddddddddddd."], palette: { d: "#2a2f3a", m: "#8a93a3", h: "#f4f7ff" } }
caption: Metal: flat smooth areas, a dark edge and one sharp bright highlight.
scale: 8
```

Colour helps, but the structure carries the material. A blue wood still reads as wood if the grain is right. Keep the same texture scale across one scene so the materials look like they belong together.

```figure
renderer: material
params: { id: wood, colours: ["#2f5f9f", "#6aa0e0", "#1d3f78"] }
caption: A blue wood still reads as wood, because the grain structure is right.
scale: 8
```
