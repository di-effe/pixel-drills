---
id: one-light
title: One light, everywhere
---
Shading is a promise: every surface in the picture is lit by the same lamp (the light source, the one place the light comes from). Break the promise and the image stops looking solid. Keep it and even a six-colour sphere looks round.

## Reading the light {#reading}
The pixels that face the lamp are the lightest. The pixels turned away are the darkest. Between them the tones step down in bands: **highlight**, **light**, **halftone**, then the **core shadow**.

Look at where the highlight is, and which way the **cast shadow** (the shadow the sphere throws on the floor) points. It always falls away from the lamp. Here is the same sphere with the lamp in four places.

```figure
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 215 }
caption: Lamp at the top-left: the highlight is top-left and the cast shadow falls to the bottom-right.
scale: 5
---
renderer: lit-form
params: { form: sphere, lamp: top-right, hue: 215 }
caption: Lamp at the top-right: everything mirrors.
scale: 5
---
renderer: lit-form
params: { form: sphere, lamp: bottom-left, hue: 215 }
caption: Lamp at the bottom-left: lit from below.
scale: 5
---
renderer: lit-form
params: { form: sphere, lamp: right, hue: 215 }
caption: Lamp at the right: the shadow falls to the left.
scale: 5
```

Now try it yourself. Below is the **light stage**, a small interactive tool: a shaded sphere and a lamp you can move. Drag on the sphere, or press one of the eight arrow buttons under it, or click the sphere and use the arrow keys. A line of text says where the lamp is. Watch where the highlight goes, and which way the cast shadow points.

```demo
widget: light-stage
params: { shape: sphere, dir: 7 }
```

Try it again with a cube. Flat faces get one tone each, so the light shows up as which faces are bright, not as a gradient.

```figure
renderer: lit-form
params: { form: cube, lamp: top-left, hue: 200 }
caption: A cube lit from the top-left: the top and the left face are lit, the right face is in shade. One tone per face.
scale: 5
---
renderer: lit-form
params: { form: cube, lamp: top-right, hue: 200 }
caption: From the top-right: the left and right swap.
scale: 5
```

Here is the light stage again, set to a cube. Move the lamp and see which faces turn bright.

```demo
widget: light-stage
params: { shape: cube, dir: 7, hue: 200 }
```

## A quick method {#method}
1. Find the highlight. The lamp is on that side.
2. Find the cast shadow. The lamp is on the opposite side from it.
3. Check the two agree. If they don't, the image has a light error.

```figure
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 20 }
caption: 1. The highlight is top-left, so the lamp is there.  2. The cast shadow is bottom-right, which is the opposite side. They agree.
scale: 6
```

Turn on the 1× preview and check again. At game size the highlight and the cast shadow are often all that is left to read.
