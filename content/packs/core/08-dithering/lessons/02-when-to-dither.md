---
id: when-to-dither
title: When to dither
---
Dithering is a tool with a cost. Use it on purpose.

## Gradients {#gradients}
A dithered gradient steps through coverage levels: for example 0, 25, 50, 75 and 100%. Use an ordered pattern, and keep each band the same width. A hard split or a mix of different patterns looks accidental. Keep the two colours close in value, or the pattern shows as noise.

```figure
renderer: dither
params: { gradient: bayer4, w: 32, h: 14 }
caption: Right: ordered patterns in bands of equal width.
scale: 5
---
renderer: dither
params: { gradient: noise, w: 32, h: 14 }
caption: Noise dither: clumps and gaps. It looks dirty.
scale: 5
---
renderer: dither
params: { gradient: split, w: 32, h: 14 }
caption: A hard split: no transition at all.
scale: 5
---
renderer: dither
params: { gradient: mixed, w: 32, h: 14 }
caption: Mixed pattern styles: the gradient looks accidental.
scale: 5
```

## When to dither, and when not {#when}
Dither when the palette is tight and you need a smooth transition, such as a sky or a large wall. Skip it on small sprites: at 16x16 a pattern covers a large part of the form and reads as noise. Many games use it sparingly, as a style for backgrounds and not for characters.

Dithering and animation clash. If a dithered area moves, its dots shimmer from frame to frame (one drawing after the next in an animation), because the pattern no longer lines up. Fix the pattern to the screen or the sprite and keep it still, or do not dither moving parts.

## Dithering as texture {#texture}
A pattern can be a material instead of a gradient: stripes for cloth, a checker for mesh or stone, sparse dots for sand. The same rules apply. Keep it regular, keep it consistent in one object, and stop where the form changes.

```figure
renderer: dither
params: { pattern: lines, w: 16, h: 16, a: "#6a4a8a", b: "#9a7ac0" }
caption: Lines: woven cloth.
scale: 6
---
renderer: dither
params: { pattern: checker, w: 16, h: 16, a: "#6a6f7a", b: "#8e94a0" }
caption: Checkerboard: mesh or rough stone.
scale: 6
---
renderer: dither
params: { pattern: bayer4, coverage: 0.25, w: 16, h: 16, a: "#d8c08a", b: "#e8d8aa" }
caption: Sparse dots: sand.
scale: 6
```
