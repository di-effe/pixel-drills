---
id: value-basics
title: Value and value scales
---
Colour has three separate properties: hue (which colour), saturation (how vivid) and **value** (how light or dark). Of the three, value does most of the work in making a picture readable.

## Value {#value}
Value is how light a colour looks, with the colour taken away. Imagine a photo turned to grey: the grey of each colour is its value.

Value is not the same as the "V" in HSV (a colour model many colour pickers use, with hue, saturation and V). HSV's V is the brightness of the strongest colour channel. A vivid yellow and a vivid blue can both have V = 100%, yet the yellow looks far lighter than the blue. The eye sees yellow and green as light, and blue and purple as dark. The drills in this course measure value with OKLab lightness (a measure of lightness built to match the eye), which follows what the eye sees.

```figure
renderer: value-bars
params: { bg: "#808080", bars: ["#ffff00", "#0000ff", "#ff0000", "#00ff00"] }
caption: Four colours at full strength (V = 100% for all of them).
scale: 5
---
renderer: value-bars
params: { bg: "#808080", bars: ["#ffff00", "#0000ff", "#ff0000", "#00ff00"], grey: true }
caption: The same picture in grey. Yellow and green are light; blue is dark. That is value.
scale: 5
```

So when you compare two colours, do not ask which is "brighter". Ask which would be the lighter grey.

## Value scales {#scale}
A **value scale** is a row of steps from dark to light. A 3-step scale (dark, mid, light) is enough for a tiny sprite. 5 steps is a good working range. 7 steps is plenty for most forms. More steps than that rarely help in pixel art, because neighbouring steps start to look the same.

```figure
renderer: colour-chips
params: { colours: ["#222222", "#808080", "#e4e4e4"], chipW: 12, chipH: 14, gap: 2, bg: "#2a2f45" }
caption: 3 steps: dark, mid, light. Enough for a tiny sprite.
scale: 4
---
renderer: colour-chips
params: { colours: ["#161616", "#424242", "#747474", "#ababab", "#e4e4e4"], chipW: 10, chipH: 14, gap: 2, bg: "#2a2f45" }
caption: 5 steps: a good working range.
scale: 4
---
renderer: colour-chips
params: { colours: ["#0b0b0b", "#262626", "#454545", "#666666", "#898989", "#aeaeae", "#d4d4d4"], chipW: 8, chipH: 14, gap: 2, bg: "#2a2f45" }
caption: 7 steps: plenty for most forms.
scale: 4
```

Two rules make a scale work:
- **Even steps.** Each step is about as different from the next as every other pair. A gap that is too small makes two steps look like one colour, and the tone seems to lose a step.
- **Use the whole range.** If your darkest colour is mid grey and your lightest is light grey, the picture looks washed out. Put a real dark and a real light at the ends.

```figure
renderer: colour-chips
params: { colours: ["#161616", "#424242", "#747474", "#ababab", "#e4e4e4"], chipW: 10, chipH: 14, gap: 2, bg: "#2a2f45" }
caption: Even steps, full range: every step is clearly different from the next.
scale: 4
---
renderer: colour-chips
params: { colours: ["#161616", "#424242", "#505050", "#ababab", "#e4e4e4"], chipW: 10, chipH: 14, gap: 2, bg: "#2a2f45" }
caption: Uneven: the 2nd, 3rd and 4th steps are almost the same grey, so the scale seems to lose a step.
scale: 4
---
renderer: colour-chips
params: { colours: ["#636363", "#717171", "#808080", "#8f8f8f", "#9e9e9e"], chipW: 10, chipH: 14, gap: 2, bg: "#2a2f45" }
caption: Narrow: no real dark and no real light. Everything looks washed out.
scale: 4
```

## Why work in grey first {#grey}
If you build a drawing in greys first, you solve value without hue getting in the way. Then you recolour it: the values stay, and so does the readability. A sprite that works in grey will work in any palette.

```figure
renderer: lit-form
params: { form: sphere, lamp: top-left, grey: true }
caption: Built in grey first: the values are settled.
scale: 5
---
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 10 }
caption: Recoloured: warm.
scale: 5
---
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 140 }
caption: Recoloured: green.
scale: 5
---
renderer: lit-form
params: { form: sphere, lamp: top-left, hue: 270 }
caption: Recoloured: purple. Same values, same readability.
scale: 5
```
