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

Keep the shift **gentle**, about 15-35 degrees at each end. Too much and the ends look like different materials. And it is a convention, not a law: a cold scene with a warm lamp may flip it. Break it on purpose, not by accident.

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

## Building a hue-shifted ramp in Aseprite, with numbers {#aseprite-ramp}
You do not have to guess the shift. Every colour has three numbers: **H** (hue, 0 to 360 degrees round the colour wheel), **S** (saturation, 0 to 100) and **V** (the HSV "V", 0 to 100; it is not the lightness measure from the Value module, but it is fine for picking). Typing those numbers is the precise, repeatable way to build a ramp: the same numbers always give the same colour, so you can rebuild the ramp tomorrow, or in another file.

In Aseprite, **click the colour box under the colour selector** (the one showing the foreground colour's hex code). A popup opens with tabs for **RGB**, **HSV**, **HSL**, **Gray** and **Mask**. Choose the **HSV** tab (stay with HSV for this recipe): it shows a slider and a number box for each of H, S and V, and you can type the number you want into each box. The selector above the box (below) is good for exploring by eye, but dragging a cursor in a square cannot give you the same colour twice, so use the numbers when you want an exact ramp. The hex code is a handy check, and you can also type it into the hex box.

```figure
renderer: screenshot
params: { file: "aseprite/colour-selector-modes.png", alt: "Aseprite's colour selector in two modes: Color Spectrum on the left, Tint/Shade/Tone on the right, each with the foreground colour hex box below" }
caption: Aseprite's colour selector, good for exploring by eye. Left: Color Spectrum. Right: Color Tint/Shade/Tone, where the hue slider picks the hue and the square picks saturation (across) and value (up). Click the box below it, with the hex code, to type exact numbers.
---
renderer: screenshot
params: { file: "aseprite/palette-ramp-swatches.png", alt: "A palette in Aseprite whose first five swatches are the five-step red ramp, then a blue ramp and a green ramp" }
caption: A palette with the ramp loaded: the first five swatches are the red ramp, dark to light. The next colours are a blue and a green ramp.
```

```figure
renderer: screenshot
params: { file: "aseprite/colour-popup-hsv.png", alt: "Aseprite's colour popup on the HSV tab, showing hue 5, saturation 85 and value 75 for the hex code bf2a1d" }
caption: The colour popup on the HSV tab. The number boxes at the right take H, S and V. This colour is step 3 of the ramp below.
```

Here is the red ramp from the picture above, as numbers you can type in (each step also has its hex code, to check against the box). Hue is in degrees; red is at 0, orange-yellow is higher, purple-red is lower (345 is 15 degrees *before* red, going toward purple).

- Step 1, darkest shadow: #4c1321 (H 345, S 75, V 30)
- Step 2, shadow: #80131c (H 355, S 85, V 50)
- Step 3, mid (the base colour): #bf2a1d (H 5, S 85, V 75)
- Step 4, light: #eb7d46 (H 20, S 70, V 92)
- Step 5, highlight: #ffdd99 (H 40, S 40, V 100)

Read the list as a recipe:
- **Hue moves in the same direction at every step**: 345, 355, 5, 20, 40. It never turns back. The steps are 10, 10, 15 and 20 degrees, so the whole ramp spans 55 degrees, with the mid colour a little below the middle.
- **Value rises by a steady amount** (30, 50, 75, 92, 100), so the steps stay even in grey.
- **Saturation is highest in the middle** (85) and drops at both ends: the darkest step is less saturated (75), and the highlight much less (40), because a bright highlight is close to white.

To make your own: pick the base colour first. Subtract 10 to 20 degrees of hue for the first shadow step and 20 to 35 for the darkest, and add 15 to 35 degrees for the light and highlight steps. Then set the values. Finally, check it in grey (the grayscale test, in the Value module): if two steps look the same grey, move their V further apart.

Aseprite also has an **Edit > Adjustments > Hue/Saturation** command, handy to shift a whole drawing's hue at once. It has four modes (HSV, HSL, and two variants with a plus), and sliders for H (hue, in degrees), S (saturation) and L or V (lightness or value). For a ramp, typing the numbers is more exact.

```figure
renderer: screenshot
params: { file: "aseprite/hue-saturation-dialog.png", alt: "Aseprite's Hue/Saturation window with mode buttons HSV, HSL, HSV+ and HSL+, and sliders for H, S, L and A, all at 0" }
caption: Edit > Adjustments > Hue/Saturation. Move H to turn every colour round the wheel together.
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
