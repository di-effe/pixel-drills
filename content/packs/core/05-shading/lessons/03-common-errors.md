---
id: common-errors
title: Common shading errors
---
Most shading mistakes come from the same habit: painting what looks pleasant instead of what the light would do. Each of the errors below is easy to spot once you know its signature. Look for them at 1× as well as zoomed in.

## Pillow shading {#pillow}
**Pillow shading** puts the lightest tone in the middle of the form and darkens toward every edge, as if the object were lit from the viewer's eye. The light direction has disappeared, so the form looks puffy and flat.

How to spot it: the highlight is in the centre, and the shadow side is not darker than the lit side. The test is simple. Cover the outline and ask where the lamp is. If you cannot tell, it is pillow shaded.

Fix: pick a lamp direction, put the highlight toward it, and move the darkest tone to the opposite side.

## Banding {#banding}
**Banding** happens when the tones run as bands of the same width, parallel to the outline, like the rings of an onion. It comes from placing each colour as a thin outline-following layer instead of as a shape that follows the form under the light.

How to spot it: stripes that repeat the shape of the edge. Fix: make the light areas big and clearly shaped, make the transitions follow the terminator, and let the tones differ in size. Few, well-shaped tones beat many thin ones.

## Mixed light directions {#mixed}
When one form has its highlight on the left and another has it on the right, or a single form has a highlight on one side and a cast shadow on the same side, the image has two lamps that don't exist. Unless you deliberately use more than one light, check every form against the same direction.

```demo
widget: light-stage
params: { shape: cube, dir: 5, hue: 20 }
```

## A cast shadow on the wrong side {#cast-wrong}
The cast shadow must fall away from the lamp. If the highlight is top-left, the shadow goes to the bottom-right. This is the quickest consistency check there is: draw a line from the highlight through the centre, and the shadow should be on that line's far end.

## Reflected light that is too bright {#reflected-bright}
Reflected light is a hint, not a second light. If it is as bright as the halftone or lighter, the shadow side stops reading as shadow. Keep it darker than the halftone and keep it thin.

## No core shadow {#no-core}
If the shadow side is one flat tone, with no darker band past the terminator and no lift at the edge, the form loses its roundness. Reserve your darkest form tone for the core shadow, and let the edge be slightly lighter.
