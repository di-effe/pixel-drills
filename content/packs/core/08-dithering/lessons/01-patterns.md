---
id: patterns
title: Dither patterns
---
**Dithering** fakes an in-between colour by mixing two palette colours in a pattern of single pixels. From a distance the eye blends them. It lets a small palette show a gradient.

## The patterns {#patterns}
- **Checkerboard (50%).** Every other pixel, alternating by row. The simplest pattern, and the one that blends best.
- **Ordered (Bayer) patterns.** A fixed threshold matrix (a small grid of numbers that decides which pixels get the second colour) gives evenly spread dots. A 2x2 matrix gives 0, 25, 50, 75 and 100% coverage (the share of pixels that use the second colour). A 4x4 matrix gives 17 levels, in steps of 1/16. Each pattern contains the sparser ones: going from 25% to 50% only adds dots.
- **Lines.** Alternate rows or columns. Reads as stripes, so it suits cloth or scanlines (the thin horizontal lines of an old TV screen) more than smooth shading.
- **Noise (random).** Dots placed by chance. Clumps and gaps appear, and they read as dirt, not as a smooth blend. Avoid it for gradients.

```figure
renderer: dither
params: { pattern: checker, coverage: 0.5, w: 16, h: 16 }
caption: Checkerboard, 50%.
scale: 6
---
renderer: dither
params: { pattern: bayer4, coverage: 0.25, w: 16, h: 16 }
caption: Ordered (Bayer 4x4), 25%.
scale: 6
---
renderer: dither
params: { pattern: bayer4, coverage: 0.75, w: 16, h: 16 }
caption: Ordered (Bayer 4x4), 75%: the sparse pattern with the colours swapped.
scale: 6
---
renderer: dither
params: { pattern: lines, coverage: 0.5, w: 16, h: 16 }
caption: Lines: reads as stripes. Cloth, or the look of an old TV.
scale: 6
---
renderer: dither
params: { pattern: noise, coverage: 0.5, w: 16, h: 16 }
caption: Noise: clumps and gaps. It looks like dirt.
scale: 6
```

## Coverage {#coverage}
**Coverage** is the share of pixels that use the second colour. 50% looks like the average of the two colours. 25% looks mostly like the base colour with a hint of the other. To estimate coverage, count the dots in one repeat of the pattern and divide by the number of cells. For a 4x4 repeat with 4 dots, that is 4/16 = 25%.

```figure
renderer: dither
params: { pattern: bayer4, coverage: 0.25, w: 16, h: 16 }
caption: 4 dots in every 4x4: 4/16 = 25%.
scale: 6
---
renderer: dither
params: { pattern: bayer4, coverage: 0.5, w: 16, h: 16 }
caption: 8 dots in every 4x4: 8/16 = 50%.
scale: 6
```

Two colours that are close in value blend smoothly. Two colours that are far apart show the pattern as a texture, with dots you can see even at 1x.

```figure
renderer: dither
params: { pattern: checker, w: 16, h: 16, a: "#3a5f8f", b: "#4a73a8" }
caption: Close in value: the pattern blends into one smooth tone.
scale: 6
---
renderer: dither
params: { pattern: checker, w: 16, h: 16, a: "#101820", b: "#f0f0f0" }
caption: Far apart in value: the pattern shows as a texture.
scale: 6
```
