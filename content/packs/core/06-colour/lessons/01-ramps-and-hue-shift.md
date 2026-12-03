---
id: ramps-and-hue-shift
title: Ramps and hue shifting
---
A **ramp** is a short row of colours from dark to light that you use to shade one material (a kind of surface, such as wood, metal or cloth). This page is about how to build one that looks alive.

## Hue, saturation and value {#hsv}
Every colour has three separate controls:
- **Hue**: which colour it is on the **colour wheel**, the colours arranged in a circle (red, orange, yellow, green, blue, purple, and back to red).
- **Saturation**: how vivid it is. Low saturation is grey-ish, high saturation is pure.
- **Value**: how light or dark it looks (see the Value module).

Most beginners only move one control at a time: they make a colour darker by lowering value and nothing else. A good ramp moves all three a little.

```figure
renderer: colour-chips
params: { colours: ["#e62e2e", "#e6e62e", "#2ee62e", "#2ee6e6", "#2e2ee6", "#e62ee6"], chipW: 14, chipH: 16, gap: 2, bg: "#2a2f45" }
caption: Hue: which colour. Same saturation and value, six hues.
scale: 5
---
renderer: colour-chips
params: { colours: ["#c3ccd9", "#98b3d9", "#6c9ad9", "#4180d9", "#216dd9", "#005ad9"], chipW: 14, chipH: 16, gap: 2, bg: "#2a2f45" }
caption: Saturation: how vivid. Grey-ish on the left, pure on the right.
scale: 5
---
renderer: colour-chips
params: { colours: ["#132640", "#1f3c66", "#2a538c", "#366ab2", "#4180d9", "#4d97ff"], chipW: 14, chipH: 16, gap: 2, bg: "#2a2f45" }
caption: Value: how light. Dark on the left, light on the right.
scale: 5
```

## Building a ramp {#ramps}
Start with the mid colour. Then add steps on both sides: darker steps toward the shadow, lighter steps toward the light. Four to six colours are enough for one material.

```figure
renderer: colour-chips
params: { colours: ["#4c1321", "#80131c", "#bf2a1d", "#eb7d46", "#ffdd99"], chipW: 18, chipH: 22, gap: 2, bg: "#2a2f45" }
caption: A ramp of five: dark steps on the left of the mid colour, light steps on the right.
scale: 5
```

Keep the value steps even, as in a value scale, and check the ramp in grey: if two neighbours look the same grey, one of them is wasted.

## Hue shifting {#hue-shift}
In a **hue-shifted** ramp the hue changes along the ramp. The common convention: shadows lean toward **blue and purple**, highlights lean toward **yellow**, moving along the shorter way round the colour wheel. A red ramp, for example, goes from purple-red in the shadows, through red, to orange-yellow in the highlights.

Why it works: a flat ramp, with one hue only, looks like the same colour with the lights dimmed. A shifted ramp looks like light and shade on a surface, with warm light and cool shadow, and it keeps shadows from turning grey and dead.

Keep the shift **gentle**, about 15-30 degrees at each end. Too much and the ends look like different materials. And it is a convention, not a law: a cold scene with a warm lamp may flip it. Break it on purpose, not by accident.

```figure
renderer: colour-chips
params: { colours: ["#4c1813", "#802820", "#b8392e", "#e64839", "#ff5040"], chipW: 18, chipH: 22, gap: 2, bg: "#2a2f45" }
caption: A flat ramp: one hue, only the value changes.
scale: 5
---
renderer: colour-chips
params: { colours: ["#4c1321", "#80131c", "#bf2a1d", "#eb7d46", "#ffdd99"], chipW: 18, chipH: 22, gap: 2, bg: "#2a2f45" }
caption: A hue-shifted ramp: shadows lean toward purple, highlights toward yellow.
scale: 5
---
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 5, shift: 0 }
caption: On a sphere, flat: the same colour with the lights dimmed.
scale: 6
---
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 5 }
caption: On a sphere, shifted: warm light and cool shadow.
scale: 6
```

## Saturation and muddy colours {#saturation}
Saturation usually rises a little from the lightest step toward the mid, and falls again in the darkest steps. The very lightest highlight is often less saturated (closer to white), and the very darkest shadow is often less saturated too.

A **muddy** colour is one that is dull and grey-brown when you wanted a rich one. It happens when you darken a colour by mixing in grey or black and lower its saturation as well. To keep shadows rich, shift the hue instead of dulling the colour.

```figure
renderer: colour-chips
params: { colours: ["#593d3a", "#804b46", "#bf3326", "#e65245", "#ffa299"], chipW: 18, chipH: 22, gap: 2, bg: "#2a2f45" }
caption: Muddy: the shadows were darkened by dulling the colour. They go grey-brown.
scale: 5
---
renderer: colour-chips
params: { colours: ["#4c0f1f", "#80131c", "#bf3326", "#eb7d46", "#ffdd99"], chipW: 18, chipH: 22, gap: 2, bg: "#2a2f45" }
caption: Rich: the shadows keep their saturation and shift hue instead.
scale: 5
```

An **oversaturated** palette has every colour at full strength. Nothing stands out because everything shouts. Keep most colours moderate, and save full saturation for the focal point.

```figure
renderer: colour-chips
params: { colours: ["#ff0000", "#ffff00", "#00ff00", "#00aaff", "#aa00ff"], chipW: 16, chipH: 22, gap: 2, bg: "#2a2f45" }
caption: Oversaturated: every colour at full strength. Nothing stands out.
scale: 5
---
renderer: colour-chips
params: { colours: ["#b27062", "#b2a562", "#62b27d", "#6298b2", "#ff9500"], chipW: 16, chipH: 22, gap: 2, bg: "#2a2f45" }
caption: Moderate colours, with full saturation kept for the one accent on the right.
scale: 5
```
