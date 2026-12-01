---
id: when-to-dither
title: When to dither
---
Dithering is a tool with a cost. Use it on purpose.

## Gradients {#gradients}
A dithered gradient steps through coverage levels: for example 0, 25, 50, 75 and 100%. Use an ordered pattern, and keep each band the same width. A hard split or a mix of different patterns looks accidental. Keep the two colours close in value, or the pattern shows as noise.

## When to dither, and when not {#when}
Dither when the palette is tight and you need a smooth transition, such as a sky or a large wall. Skip it on small sprites: at 16x16 a pattern covers a large part of the form and reads as noise. Many games use it sparingly, as a style for backgrounds and not for characters.

Dithering and animation clash. If a dithered area moves, its dots shimmer from frame to frame, because the pattern no longer lines up. Fix the pattern to the screen or the sprite and keep it still, or do not dither moving parts.

## Dithering as texture {#texture}
A pattern can be a material instead of a gradient: stripes for cloth, a checker for mesh or stone, sparse dots for sand. The same rules apply. Keep it regular, keep it consistent in one object, and stop where the form changes.
