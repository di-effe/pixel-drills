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

Keep the value steps even, as in a value scale, and check the ramp in grey: if two neighbours look the same grey, one of them is wasted. Here is the ramp above with its grey directly under it. Five clearly different greys: nothing is wasted.

```figure
renderer: colour-chips
params: { colours: ["#4c1321", "#80131c", "#bf2a1d", "#eb7d46", "#ffdd99"], chipW: 18, chipH: 16, gap: 2, bg: "#2a2f45", greyBelow: true }
caption: The ramp (top) and the same ramp in grey (bottom). Each step is a different grey, so every colour earns its place.
scale: 5
```

## Hue shifting {#hue-shift}
In a **hue-shifted** ramp the hue changes along the ramp. This is the usual way pixel artists build ramps, a widespread convention but not a formal standard: nobody enforces it, and plenty of good work breaks it. The convention: shadows lean toward **blue and purple**, highlights lean toward **yellow**, moving along the shorter way round the colour wheel. A red ramp, for example, goes from purple-red in the shadows, through red, to orange-yellow in the highlights.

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
```

Now the same two ramps on a sphere. On the left the colour is flat and looks like a dimmed lamp; on the right the shifted ramp looks lit.

```figure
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

### A complete example: a three-colour ramp {#three-colour}
The smallest useful ramp has three colours: a **base** (the object in ordinary light), a **shadow** and a **light**. This section gives you a starting recipe, explains why each number is what it is, and then walks through building it in Aseprite, click by click.

> **The recipe.** Start from your base colour. Make the **shadow** a bit bluer, a bit richer and much darker. Make the **light** a bit more yellow, a bit paler and much lighter.

| Control | Shadow (from the base) | Light (from the base) | Why |
|---|---|---|---|
| **Hue** | 15 to 30 degrees toward blue or purple | 15 to 30 degrees toward yellow | Cool shadow, warm light, as in nature; small enough to stay the same material |
| **Saturation** | up about 10 | down 15 to 20 | Dark colours turn grey-brown (muddy) if left alone; bright colours wash out toward white |
| **Value** | down about 25 | up about 25 | Keeps the three steps evenly spread in lightness |

### Why these numbers? {#why}
Honest answer first: **they are a convention and a starting point, not a law.** Pixel artists learn them by looking at light in the world and at other people's art, then adjust by eye. There is no formula that gives "the right" shadow. What the numbers do give you is a good first try that is already close, so your eye only has to fix small things.

- **Hue, 15 to 30 degrees.** As a rough guide: a shift of only a few degrees is hard to see, and the ramp reads as one colour with the lights dimmed. A shift much beyond 40 starts to look like a different material: green turns teal, then blue. Around 20 is a safe middle. Use the same size both ways when in doubt.
- **Saturation, up in the shadow and down in the light.** In HSV (the model the popup uses), a colour with its value lowered keeps the same saturation number but looks duller to the eye, so we nudge saturation up to keep the shadow rich. A light colour moves toward white, and white has no saturation, so we nudge it down. Both nudges are small and different in size on purpose: a light loses more saturation than a shadow gains.
- **Value, about 25 either way.** This is the one with a real target: three steps that are evenly spread in lightness, so that the ramp holds up in grey. With a base of 65, steps of 25 land on 40 and 90, and the lightness of the three colours comes out at 45%, 64% and 84% (gaps of 19 and 20). Round numbers are easier to remember. They are not special: if two steps look too close in the grey check, move one by 5.

```figure
renderer: colour-chips
params: { colours: ["#32a662", "#32a63b", "#4fa632"], chipW: 22, chipH: 18, gap: 2, bg: "#2a2f45" }
caption: Hue only (145, 125, 105): the colour leans blue on the left and yellow on the right, but the lightness barely moves.
scale: 4
---
renderer: colour-chips
params: { colours: ["#21a62c", "#32a63b", "#53a65a"], chipW: 22, chipH: 18, gap: 2, bg: "#2a2f45" }
caption: Saturation only (80, 70, 50): from richer to paler, same lightness.
scale: 4
---
renderer: colour-chips
params: { colours: ["#1f6625", "#32a63b", "#45e652"], chipW: 22, chipH: 18, gap: 2, bg: "#2a2f45" }
caption: Value only (40, 65, 90): the lightness changes a lot, the colour does not.
scale: 4
```

```figure
renderer: pixel-art
params: { art: ["aaabbbcccdddeeefffggghhhiiijjjkkklllmmmnnnooopppqqqrrrssstttuuuvvvwwwxxxyyyzzzAAABBBCCC", "aaabbbcccdddeeefffggghhhiiijjjkkklllmmmnnnooopppqqqrrrssstttuuuvvvwwwxxxyyyzzzAAABBBCCC", "aaabbbcccdddeeefffggghhhiiijjjkkklllmmmnnnooopppqqqrrrssstttuuuvvvwwwxxxyyyzzzAAABBBCCC", "aaabbbcccdddeeefffggghhhiiijjjkkklllmmmnnnooopppqqqrrrssstttuuuvvvwwwxxxyyyzzzAAABBBCCC", "aaabbbcccdddeeefffggghhhiiijjjkkklllmmmnnnooopppqqqrrrssstttuuuvvvwwwxxxyyyzzzAAABBBCCC", "aaabbbcccdddeeefffggghhhiiijjjkkklllmmmnnnooopppqqqrrrssstttuuuvvvwwwxxxyyyzzzAAABBBCCC", "aaabbbcccdddeeefffggghhhiiijjjkkklllmmmnnnooopppqqqrrrssstttuuuvvvwwwxxxyyyzzzAAABBBCCC", "aaabbbcccdddeeefffggghhhiiijjjkkklllmmmnnnooopppqqqrrrssstttuuuvvvwwwxxxyyyzzzAAABBBCCC", ".......................................................................................", "...........................333.........222.........111.................................", "...........................333.........222.........111.................................", "...........................333.........222.........111................................."], palette: {a: "#a6a632", b: "#9ca632", c: "#92a632", d: "#89a632", e: "#7fa632", f: "#75a632", g: "#6ca632", h: "#62a632", i: "#58a632", j: "#4fa632", k: "#45a632", l: "#3ba632", m: "#32a632", n: "#32a63b", o: "#32a645", p: "#32a64f", q: "#32a658", r: "#32a662", s: "#32a66c", t: "#32a675", u: "#32a67f", v: "#32a689", w: "#32a692", x: "#32a69c", y: "#32a6a6", z: "#329ca6", A: "#3292a6", B: "#3289a6", C: "#327fa6", 1: "#146636", 2: "#32a63b", 3: "#8fe673"} }
caption: The hue strip from yellow (left) to cyan (right), at the base's saturation and value. Under it, three blocks mark where the colours sit: the light on the left (hue 105), the base in the middle (125) and the shadow on the right (145). A short step each way, not a long one.
scale: 4
```

### Which way is "toward blue" for my colour? {#direction}
The rule is about **direction on the colour wheel**, never about plus or minus. Shadows move toward blue and purple, lights toward yellow, each the shorter way round. So the signs depend on where your base starts:

| Base colour | Shadow hue moves | Light hue moves |
|---|---|---|
| **Red** (0) | down, to about 345 (purple-red) | up, to about 20 (orange) |
| **Orange** (30) | down, to about 10 (red) | up, to about 50 (yellow-orange) |
| **Yellow** (60) | down, to about 40 (orange) | stays, or up a little toward green |
| **Green** (125) | up, to about 145 (teal) | down, to about 105 (yellow-green) |
| **Blue** (225) | up, to about 245 (violet) | down, to about 205 (cyan) |
| **Purple** (280) | down, to about 260 (blue-violet) | up, to about 300 (magenta) |

Hue numbers wrap round: 350 and -10 are the same, and so are 370 and 10. Yellow is already the target for the light, and blue is a long way from it, so for those two the shift is a judgement call. That is normal: the table is a guide for where to start.

### Build it in Aseprite {#build}
We use the green base from the pictures, so you get exactly the same colours as here.

| Step | H | S | V | Hex | Lightness |
|---|---|---|---|---|---|
| **Shadow** | 145 | 80 | 40 | `146636` | 45% |
| **Base** | 125 | 70 | 65 | `32a63b` | 64% |
| **Light** | 105 | 50 | 90 | `8fe673` | 84% |

**1. The base.**
1. Click the foreground colour box (under the colour selector). The colour popup opens.
2. Click the **HSV** tab.
3. Click the **H** number box, type **125** and press Tab. Do the same for **S** (**70**) and **V** (**65**). The hex box shows `32a63b`.
4. Close the popup (the x at its top right). Click the small red button with an exclamation mark next to the colour box: its tooltip says "Add foreground color to the palette". The base is now a swatch.

**2. The shadow.** From the base: hue **+20**, saturation **+10**, value **-25**. Open the popup again and type **145**, **80**, **40**. Add it to the palette the same way.

**3. The light.** From the base: hue **-20**, saturation **-20**, value **+25**. Type **105**, **50**, **90**. Add it too.

```figure
renderer: screenshot
params: { file: "aseprite/colour-popup-shadow.png", alt: "Aseprite's colour popup on the HSV tab showing H 145, S 80 and V 40, hex 146636" }
caption: The shadow typed into the popup: H 145, S 80, V 40.
---
renderer: screenshot
params: { file: "aseprite/palette-three-swatches.png", alt: "Three green swatches in Aseprite's palette: the base, the dark shadow and the light" }
caption: The three swatches in the palette, in the order we added them: base, shadow, light. The corner mark shows the selected one.
---
renderer: colour-chips
params: { colours: ["#146636", "#32a63b", "#8fe673"], chipW: 22, chipH: 22, gap: 2, bg: "#2a2f45" }
caption: The same three colours in ramp order: shadow, base, light.
scale: 5
```

To try them, click a swatch in the palette (it becomes the foreground colour) and draw with the pencil.

### What the shift buys you {#payoff}
Here is the same simple ball painted with the same three tones of value, once with only the value changed and once with the recipe above.

```figure
renderer: pixel-art
params: { art: ["...............", ".....llllb.....", "...lllllllbb...", "..lllllllbbbb..", "..lllllllbbbb..", ".lllllllbbbbbs.", ".llllllbbbbbss.", ".lllllbbbbbbss.", ".bllbbbbbbbsss.", ".bbbbbbbbbssss.", "..bbbbbbbssss..", "..bbbbbssssss..", "...sssssssss...", ".....sssss.....", "..............."], palette: { s: "#1f6625", b: "#32a63b", l: "#45e652" } }
caption: Value only: the same hue everywhere. It reads as one colour with the lights dimmed.
scale: 10
---
renderer: pixel-art
params: { art: ["...............", ".....llllb.....", "...lllllllbb...", "..lllllllbbbb..", "..lllllllbbbb..", ".lllllllbbbbbs.", ".llllllbbbbbss.", ".lllllbbbbbbss.", ".bllbbbbbbbsss.", ".bbbbbbbbbssss.", "..bbbbbbbssss..", "..bbbbbssssss..", "...sssssssss...", ".....sssss.....", "..............."], palette: { s: "#146636", b: "#32a63b", l: "#8fe673" } }
caption: With the recipe: the shadow is cooler, the light warmer. It looks lit, not dimmed.
scale: 10
```

### Check your work {#check}
| Check | How | A good result looks like |
|---|---|---|
| **In grey** | Use the grayscale test from the Value module | Three clearly different greys, evenly spread (here 45%, 64%, 84%) |
| **By eye** | Look at the three colours side by side | The shadow looks cooler and the light warmer than the base, not just darker and lighter |
| **By the numbers** | Compare each H, S, V with the base | Hue moved in opposite directions, and so did saturation |

> **If the numbers run out.** Value stops at 100 and at 0, and saturation too. A base with V 85 cannot go up by 25. Then use what room you have (go up to 100), and if the steps still look uneven in grey, move the base down a little instead. The grey check, not the arithmetic, has the last word.

### Now you try it, with an orange base {#try}
Use **H 30, S 80, V 85** as the base. Work out the shadow and the light with the recipe, using the direction table, then compare.

| Step | H | S | V | Hex | Lightness |
|---|---|---|---|---|---|
| **Shadow** | 10 | 90 | 60 | `99260f` | 45% |
| **Base** | 30 | 80 | 85 | `d9822b` | 69% |
| **Light** | 50 | 60 | 100 | `ffe666` | 92% |

The shadow went down in hue (toward red and purple), the light went up (toward yellow). The light's value stopped at 100, as the callout above warned. If your numbers differ a little, that is fine: the direction of each change is what counts.

### The same idea with five steps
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
