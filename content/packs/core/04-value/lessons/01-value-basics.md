---
id: value-basics
title: Value and value scales
---
Colour has three separate properties: hue (which colour), saturation (how vivid) and **value** (how light or dark). Of the three, value does most of the work in making a picture readable.

## Value {#value}
Value is how light a colour looks, with the colour taken away. Imagine a photo turned to grey: the grey of each colour is its value.

Value is not the same as the "V" in HSV. HSV's V is the brightness of the strongest colour channel. A vivid yellow and a vivid blue can both have V = 100%, yet the yellow looks far lighter than the blue. The eye sees yellow and green as light, and blue and purple as dark. The drills in this course measure value with OKLab lightness, which follows what the eye sees.

So when you compare two colours, do not ask which is "brighter". Ask which would be the lighter grey.

## Value scales {#scale}
A **value scale** is a row of steps from dark to light. A 3-step scale (dark, mid, light) is enough for a tiny sprite. 5 steps is a good working range. 7 steps is plenty for most forms. More steps than that rarely help in pixel art, because neighbouring steps start to look the same.

Two rules make a scale work:
- **Even steps.** Each step is about as different from the next as every other pair. A gap that is too small makes two steps look like one colour, and the tone seems to lose a step.
- **Use the whole range.** If your darkest colour is mid grey and your lightest is light grey, the picture looks washed out. Put a real dark and a real light at the ends.

## Why work in grey first {#grey}
If you build a drawing in greys first, you solve value without hue getting in the way. Then you recolour it: the values stay, and so does the readability. A sprite that works in grey will work in any palette.
