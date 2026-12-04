---
id: common-errors
title: Common shading errors
---
Most shading mistakes come from the same habit: painting what looks pleasant instead of what the light would do. Each of the errors below is easy to spot once you know its signature. Look for them at 1× as well as zoomed in.

## Pillow shading {#pillow}
**Pillow shading** puts the lightest tone in the middle of the form and darkens toward every edge, as if the object were lit from the viewer's eye. The light direction has disappeared, so the form looks puffy and flat.

How to spot it: the highlight is in the centre, and the shadow side is not darker than the lit side. The test is simple. Cover the outline and ask where the lamp is. If you cannot tell, it is pillow shaded.

```figure
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 140 }
caption: Correct: the lamp is clearly top-left.
scale: 7
---
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 140, error: pillow }
caption: Pillow shading: lightest in the middle, darker toward every edge. Where is the lamp? You cannot tell.
scale: 7
```

Fix: pick a lamp direction, put the highlight toward it, and move the darkest tone to the opposite side.

## Banding {#banding}
**Banding** happens when the tones run as bands of the same width, parallel to the outline, like the rings of an onion. It comes from placing each colour as a thin outline-following layer instead of as a shape that follows the form under the light.

How to spot it: stripes that repeat the shape of the edge. Fix: make the light areas big and clearly shaped, make the transitions follow the terminator, and let the tones differ in size. Few, well-shaped tones beat many thin ones.

```figure
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 210 }
caption: Tones that follow the light: a big lit area and a curved terminator.
scale: 7
---
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 210, error: banding }
caption: Banding: equal stripes that copy the outline, like the rings of an onion.
scale: 7
```

Banding is hard to see at 1×, so here is the lower-right part of each sphere, zoomed in. Follow one colour with your eye: in the banded sphere every colour is a stripe of the same width that runs parallel to the outline, so the stripes are nested like the layers of an onion. In the good sphere the tones have different sizes and their borders cross the form instead of copying the edge.

```figure
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 210, crop: [12, 10, 16, 16] }
caption: Good, zoomed in: tones of different sizes, with a border that cuts across the form.
scale: 14
---
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 210, error: banding, crop: [12, 10, 16, 16] }
caption: Banding, zoomed in: every stripe is about the same width and follows the outline.
scale: 14
```

## Mixed light directions {#mixed}
When one form has its highlight on the left and another has it on the right, or a single form has a highlight on one side and a cast shadow on the same side, the image has two lamps that don't exist. Unless you deliberately use more than one light, check every form against the same direction.

```figure
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 20 }
caption: One lamp, one highlight.
scale: 7
---
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 20, error: mixed }
caption: A stray second highlight on the right: the form is lit by a lamp that does not exist.
scale: 7
```

For comparison, here is the **light stage** (a shaded form with a lamp you move, from the first shading lesson), set to a cube. With one lamp, every face agrees with it: move the lamp and check that the bright faces are always the ones turned toward it.

```demo
widget: light-stage
params: { shape: cube, dir: 5, hue: 20 }
```

## A cast shadow on the wrong side {#cast-wrong}
The cast shadow must fall away from the lamp. If the highlight is top-left, the shadow goes to the bottom-right. This is the quickest consistency check there is: draw a line from the highlight through the centre, and the shadow should be on that line's far end.

```figure
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 280 }
caption: The shadow falls away from the lamp.
scale: 7
---
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 280, error: castWrong }
caption: Wrong side: the highlight is top-left but the shadow is on the left too, toward the lamp.
scale: 7
```

## Reflected light that is too bright {#reflected-bright}
Reflected light is a hint, not a second light. If it is as bright as the halftone or lighter, the shadow side stops reading as shadow. Keep it darker than the halftone and keep it thin.

```figure
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 140 }
caption: A hint of reflected light.
scale: 7
---
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 140, error: reflectedTooBright }
caption: Too bright: nearly as light as the lit side.
scale: 7
```

## No core shadow {#no-core}
If the shadow side is one flat tone, with no darker band past the terminator and no lift at the edge, the form loses its roundness. Reserve your darkest form tone for the core shadow, and let the edge be slightly lighter.

```figure
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 30 }
caption: A darker band past the terminator, then a lift at the edge.
scale: 7
---
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 30, error: noCoreShadow }
caption: No core shadow: one flat tone on the whole shadow side.
scale: 7
```
