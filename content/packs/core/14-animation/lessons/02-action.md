---
id: action
title: Attacks, smears, sub-pixels and effects
---
## Attacks {#attacks}
An attack has three parts: **anticipation** (the wind-up), the **strike** (very fast, often one or two frames) and **recovery** (a slower return to the neutral pose).
- **Hold the wind-up.** A longer anticipation tells the player what is coming. For a fast enemy it can be a single frame.
- **Make the strike short.** The fewer the frames, the harder the hit feels.
- **Keep the recovery readable.** It is where the player gets the chance to react.

## Smears {#smears}
A **smear** stretches a fast-moving part across the frames it travels through, so the eye sees a blur of motion. In a sword slash, one frame draws the blade as a curved wedge.
- Use one or two smear frames, not more.
- Keep the colours of the object, not a flat blur.
- Smears are for fast motion only. Slow parts are drawn as they are.

## Sub-pixel animation {#subpixel}
When a motion is smaller than a pixel, you cannot move a shape. Instead you change the colour of its edge pixels: a slightly lighter or darker pixel suggests the shape moved half a pixel.
- It is useful for breathing, small bobbing and slow movement.
- It works best on shapes with a soft shading ramp.
- The change must be a step in the ramp, not a random colour.

## Boiling {#boiling}
**Boiling** is unwanted flicker: pixels of a still shape change from frame to frame. It happens when you redraw each frame by hand without a shared base.
- Copy the parts that do not move.
- Change only the pixels that belong to the motion.
- Check it by playing the loop at 1x.

## Effects {#fx}
Dust, sparks, hits and explosions are short animations of their own.
- **Few frames, fast.** Three to six frames at 50 to 80 ms is enough.
- **Start bright and big, end dark and small.** A hit flash is the lightest colour for one frame, then the effect fades through the ramp.
- **Keep them clear of the gameplay.** An effect must not hide the character or the enemy.
