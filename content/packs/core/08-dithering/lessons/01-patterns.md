---
id: patterns
title: Dither patterns
---
**Dithering** fakes an in-between colour by mixing two palette colours in a pattern of single pixels. From a distance the eye blends them. It lets a small palette show a gradient.

## The patterns {#patterns}
- **Checkerboard (50%).** Every other pixel, alternating by row. The simplest pattern, and the one that blends best.
- **Ordered (Bayer) patterns.** A fixed threshold matrix gives evenly spread dots. A 2x2 matrix gives 0, 25, 50, 75 and 100% coverage. A 4x4 matrix gives 17 levels, in steps of 1/16. Each pattern contains the sparser ones: going from 25% to 50% only adds dots.
- **Lines.** Alternate rows or columns. Reads as stripes, so it suits cloth or scanlines more than smooth shading.
- **Noise (random).** Dots placed by chance. Clumps and gaps appear, and they read as dirt, not as a smooth blend. Avoid it for gradients.

## Coverage {#coverage}
**Coverage** is the share of pixels that use the second colour. 50% looks like the average of the two colours. 25% looks mostly like the base colour with a hint of the other. To estimate coverage, count the dots in one repeat of the pattern and divide by the number of cells. For a 4x4 repeat with 4 dots, that is 4/16 = 25%.

Two colours that are close in value blend smoothly. Two colours that are far apart show the pattern as a texture, with dots you can see even at 1x.
