---
id: depth
title: Depth and parallax
---
A background has one job: it makes the world feel deep without getting in the way of the game. Two tools do most of the work: atmospheric perspective and parallax.

## Atmospheric perspective {#atmospheric}
Air and haze soften what is far away. Distant hills lose contrast and move toward the colour of the sky. Near hills keep their full contrast and colour.
- **Far is close to the sky colour.** In a day scene far hills are light and pale. In a night scene they are dark, just like the sky.
- **Contrast grows toward the viewer.** Each layer is a little stronger than the one behind it.
- **Saturation drops with distance.** Far layers are less vivid, and often a bit cooler.
- **Keep the order.** If a far layer is stronger than a near one, the depth flips and the eye is confused.
- **Few layers, clear steps.** Three to five layers with an obvious step between them read better than many layers that are almost the same.

## Parallax {#parallax}
In a scrolling game, far layers move slowly and near layers move fast. This is **parallax**, and it adds depth in motion.
- **Speed follows distance.** A sky may move at 0 to 10% of the camera speed, far hills at 20%, near hills at 50% and the playfield at 100%.
- **Match the art to the speed.** A layer that moves slowly should also look far: low contrast, soft shapes, small details.
- **Wrap layers horizontally.** Each layer is a seamless strip, as in the tiles module, so it can scroll forever.
- **Use whole pixels.** Move a layer by whole pixels per frame, or it shimmers. Slow layers can move one pixel every few frames.
- **Vary the layer widths.** Strips of different widths stop the whole picture from repeating at the same place.
