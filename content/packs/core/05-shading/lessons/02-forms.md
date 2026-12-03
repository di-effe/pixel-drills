---
id: forms
title: The tones of a lit form
---
Under one light, every rounded form passes through the same sequence of tones. Learn the sequence once and you can shade a sphere, a barrel or a potion bottle. A small ramp (a row of colours from dark to light) of five or six colours is enough to show all of it.

## The tones, lit side to dark side {#tones}
1. **Highlight.** The spot that faces the lamp most directly. Small, and the lightest colour in the ramp.
2. **Light.** The broad lit area around the highlight.
3. **Halftone.** The middle tone, where the surface starts to turn away from the lamp.
4. **Terminator.** Not a colour but a line: the place where the lit side gives way to the shadow side.
5. **Core shadow.** The darkest part of the form itself, just past the terminator.
6. **Reflected light.** A faint lift near the shadow-side edge, caused by light bouncing back from the floor or nearby surfaces.
7. **Cast shadow.** The shadow the form throws on the floor, away from the lamp.

```figure
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 140 }
caption: All the tones on one sphere. Small highlight, broad light, halftone, a core shadow past the terminator, a faint reflected light at the edge, and the cast shadow on the floor.
scale: 9
---
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 140, tones: 3 }
caption: The same sphere in three tones: light, mid, dark. Enough for a tiny sprite; you lose the halftone, the reflected light and the highlight.
scale: 9
```

Here is the **light stage** from the previous lesson (a shaded form with a lamp you move: drag it, or use the arrow buttons). Step the lamp around the sphere and follow each tone. They all rotate with the light.

```demo
widget: light-stage
params: { shape: sphere, dir: 1, hue: 140 }
```

## The terminator {#terminator}
The terminator is where a surface turns from facing the lamp to facing away. On a sphere it is a curve across the middle of the form, at a right angle to the light direction. A hard-edged pixel style shows it as the boundary between the halftone and the core shadow. Every form has one, and it is the line your eye uses to decide whether the shape is round.

```figure
renderer: lit-form
params: { form: cube, lamp: top-left, hue: 200 }
caption: On a cube the terminator is an edge: the line where the bright faces meet the dark face.
scale: 7
---
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 200 }
caption: On a sphere it is a curve across the middle, at a right angle to the light.
scale: 7
```

## Core shadow {#core-shadow}
The core shadow is the darkest region **of the form**. It sits just past the terminator, **not** on the outline. Between the core shadow and the shadow-side edge there is room for reflected light, which is why the very edge is often a little lighter than the core. If the darkest colour hugs the outline all the way round, the form reads as flat.

```figure
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 20 }
caption: The darkest tone sits just inside the shadow edge, with a little lift at the edge. This reads as round.
scale: 7
---
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 20, error: noCoreShadow }
caption: No core shadow: the whole shadow side is one flat tone. The form loses its roundness.
scale: 7
```

## Reflected light {#reflected}
Light bounces off the floor and nearby objects and reaches the shadow side. Keep it subtle: darker than the halftone, and only a thin band along the edge. If it becomes as bright as the lit side, the form looks lit from two directions.

```figure
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 280 }
caption: Subtle reflected light: a thin band, darker than the halftone.
scale: 7
---
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 280, error: reflectedTooBright }
caption: Too bright: the shadow side stops reading as shadow.
scale: 7
```

## Cast shadows {#cast}
A cast shadow falls on the opposite side from the lamp. Its shape is the form's silhouette stretched along the floor. It is usually the darkest area of the whole scene, and it anchors the object to the ground. Check it against the highlight: the lamp is on the side away from the shadow.

```figure
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 20 }
caption: Lamp top-left: the shadow falls bottom-right.
scale: 6
---
renderer: lit-form
params: { form: sphere, lamp: left, hue: 20 }
caption: Lamp at the left: the shadow is longer and falls to the right.
scale: 6
---
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 20, elevation: 75 }
caption: A lamp high overhead: the shadow is short and tucked under the form.
scale: 6
```

## Occlusion shadows {#occlusion}
Where two surfaces nearly touch, such as a ball meeting the floor or a cup meeting a table, little light gets in. Add a small, dark **occlusion** shadow in that crease. It is separate from the cast shadow and does not depend on the light direction.

## Other forms {#shapes}
The same tones appear on every form, but the shapes of the bands change. A **cube** has flat faces, so each face gets one tone and the terminator is an edge. A **cylinder** has bands that run along its length. A **cone** narrows them toward the tip. A **torus** (a ring) has a highlight on the side of the ring facing the lamp, and the inner wall of the hole that faces away from the lamp falls into shadow.

```figure
renderer: lit-form
params: { form: cube, lamp: top-left, hue: 30 }
caption: Cube: flat faces, one tone each.
scale: 5
---
renderer: lit-form
params: { form: cylinder, lamp: top-left, hue: 210 }
caption: Cylinder: bands that run along its length.
scale: 5
---
renderer: lit-form
params: { form: cone, lamp: top-left, hue: 50 }
caption: Cone: the bands narrow toward the tip.
scale: 5
---
renderer: lit-form
params: { form: torus, lamp: top-left, hue: 330 }
caption: Torus: a highlight on the near side of the ring and shadow inside the hole.
scale: 5
```

The light stage again, this time with a cylinder. Follow the bands as you move the lamp.

```demo
widget: light-stage
params: { shape: cylinder, dir: 7, hue: 210 }
```

And with a torus: watch the shadow inside the hole.

```demo
widget: light-stage
params: { shape: torus, dir: 7, hue: 330 }
```
