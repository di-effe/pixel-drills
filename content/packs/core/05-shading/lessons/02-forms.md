---
id: forms
title: The tones of a lit form
---
Under one light, every rounded form passes through the same sequence of tones. Learn the sequence once and you can shade a sphere, a barrel or a potion bottle. A small ramp (a row of colours from dark to light) of five or six colours is enough to show all of it.

## The tones, lit side to dark side {#tones}
1. **Highlight.** The spot that faces the lamp most directly. Small, and the lightest colour in the ramp.
2. **Light.** The broad lit area around the highlight.
3. **Halftone.** The form's own, true colour: the **base colour** you would name if asked "what colour is this ball?". It is the middle of the ramp, on the part of the surface that turns away from the lamp but is not yet in shadow.
4. **Terminator.** Not a tone and not an area: an imaginary line, the exact place where the lit side ends and the shadow side begins. In a finished drawing there is no line drawn there (you would see only the edge where the halftone meets the next tone), so the picture below marks it with red dots.
5. **Core shadow.** The darkest band on the form itself, just past the terminator. This one *is* an area: a strip of dark pixels.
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
Three words are easy to mix up, so here they are once, side by side:

| Word | What it is | Where it is |
|---|---|---|
| **Terminator** | An imaginary **line**, with no width | The curve where the surface turns edge-on to the lamp |
| **Shadow side** | A whole **area** | Everything past the terminator, away from the lamp |
| **Core shadow** | A **band** of the darkest tone | The first strip of the shadow side, just past the terminator |

So the terminator is the border, the shadow side is the country behind it, and the core shadow is the darkest strip right at the border. On a sphere the terminator is a curve across the middle of the form, bowing away from the lamp; a hard-edged pixel style shows it as the boundary between the halftone and the core shadow. Every form has one, and it is the curve your eye uses to decide whether the shape is round.

```figure
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 200, elevation: 12 }
caption: A sphere as you would draw it, with a low lamp. There is no line at the terminator, only a change of tone.
scale: 8
---
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 200, elevation: 12, mark: terminator }
caption: The same sphere with the terminator marked in red dots. On the lamp side of the dots: the lit side. On the other side: the shadow side. A higher lamp would push the dots toward the far edge.
scale: 8
```

```figure
renderer: lit-form
params: { form: cube, lamp: top-left, hue: 200 }
caption: On a cube the terminator is not a curve but an edge: the line where the bright faces meet the dark face.
scale: 7
```

## Core shadow {#core-shadow}
The core shadow is the darkest region **of the form**. It sits just past the terminator, **not** on the outline. Between the core shadow and the shadow-side edge there is room for reflected light, which is why the very edge is often a little lighter than the core. If the darkest colour hugs the outline all the way round, the form reads as flat.

**Why there?** Walk across a sphere from the lamp side to the far edge:
1. In the lit area, the surface faces the lamp and gets direct light. The more it faces the lamp, the brighter it is.
2. At the terminator the surface is edge-on to the lamp, so the direct light drops to nothing.
3. Past the terminator the surface faces away, so it gets *no direct light at all*. The only light it can get is bounced light from the floor and nearby things (the reflected light), and that bounce reaches the surface only where it faces down and out toward the floor, which is near the far edge.
4. So just past the terminator, where the surface has lost the lamp and does not yet face the bounce, there is the least light of all. That is the core shadow.

**Why a band, and why so thin?** The core shadow is the stretch between "the lamp can no longer reach" and "the bounce starts to reach", and on a small sprite that stretch is only one to three pixels wide. Draw it as a band of one dark colour that follows the curve of the terminator, with the reflected light as a thin lift between it and the edge. Make it too wide and the form loses its lit side; leave it out and the reflected light has nothing to contrast with.

Two different things can both be called "dark" here, so keep them apart: the **colour** of the core shadow is the darkest in the form's ramp, and its **shape** is that thin band. Both come from the same cause: it is the place that receives the least light.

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

Think of the difference like this. The **cast shadow** is the dark shape that the form blocks from the lamp, so it points away from the light and can be long or short. The **occlusion shadow** is not about the lamp at all: it is the spot where the surroundings (the floor and the ball itself) block the *general* light from the sky and the room. It sits in the crease, it is the darkest spot on the floor, and it stays put when you move the lamp.

```figure
renderer: pixel-art
params: { art: ["..........................", "......hhhllm..............", ".....hhhlllmm.............", "....hhhllllmmd............", "....llllllmmdd............", "....lllllmmmdd............", "....lllmmmmddd............", "....mmmmmddddc............", "....mmmmddddcd............", ".....ddddddcd.............", "......dddccd..............", "ffffffffffsssssssssssfffff", "ffffffffffsssssssssssfffff", "fffffffffffsssssssssffffff", "ffffffffffffffffffffffffff", "ffffffffffffffffffffffffff", "ffffffffffffffffffffffffff"], palette: { h: "#e8f7c8", l: "#a6dc8e", m: "#63b07c", d: "#3f7f6e", c: "#2a5652", f: "#566186", s: "#3a4366", k: "#1a1f36" } }
caption: A ball on a floor with a cast shadow only. Nothing darkens the contact point, so the ball looks only lightly set down.
scale: 9
---
renderer: pixel-art
params: { art: ["..........................", "......hhhllm..............", ".....hhhlllmm.............", "....hhhllllmmd............", "....llllllmmdd............", "....lllllmmmdd............", "....lllmmmmddd............", "....mmmmmddddc............", "....mmmmddddcd............", ".....ddddddcd.............", "......dddccd..............", "ffffffkkkkkkkksssssssfffff", "ffffffffkkkksssssssssfffff", "fffffffffffsssssssssffffff", "ffffffffffffffffffffffffff", "ffffffffffffffffffffffffff", "ffffffffffffffffffffffffff"], palette: { h: "#e8f7c8", l: "#a6dc8e", m: "#63b07c", d: "#3f7f6e", c: "#2a5652", f: "#566186", s: "#3a4366", k: "#1a1f36" } }
caption: Add an occlusion shadow: a small, very dark patch right where the ball meets the floor. Now it sits on the floor. Note it is darker than the cast shadow.
scale: 9
```

Other places to use it: under a cup on a table, where a sleeve meets an arm, in the fold between a hat's brim and its crown, and where two boxes touch. Keep it small, one or two pixels wide, or it becomes a second cast shadow.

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
