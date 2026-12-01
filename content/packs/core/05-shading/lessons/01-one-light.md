---
id: one-light
title: One light, everywhere
---
Shading is a promise: every surface in the picture is lit by the same lamp. Break the promise and the image stops looking solid. Keep it and even a six-colour sphere looks round.

## Reading the light {#reading}
The pixels that face the lamp are the lightest. The pixels turned away are the darkest. Between them the tones step down in bands: **highlight**, **light**, **halftone**, then the **core shadow**.

Drag the lamp around the sphere below, or press the arrow keys while the image has focus. Watch where the highlight goes, and which way the **cast shadow** on the floor points. It always falls away from the lamp.

```demo
widget: light-stage
params: { shape: sphere, dir: 7 }
```

Try it again with a cube. Flat faces get one tone each, so the light shows up as which faces are bright, not as a gradient.

```demo
widget: light-stage
params: { shape: cube, dir: 7, hue: 200 }
```

## A quick method {#method}
1. Find the highlight. The lamp is on that side.
2. Find the cast shadow. The lamp is on the opposite side from it.
3. Check the two agree. If they don't, the image has a light error.

Turn on the 1× preview and check again. At game size the highlight and the cast shadow are often all that is left to read.
