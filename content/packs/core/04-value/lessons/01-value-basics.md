---
id: value-basics
title: Value and value scales
---
When you say "that red", you are really describing three different things at once. Pixel art needs them apart, because each one does a different job. This lesson separates them, then focuses on the one that matters most: **value**.

## The three parts of a colour {#parts}
Think of describing a paint to a friend. You would say which colour family it is, how strong or washed-out it is, and how light or dark it is. Those are the three properties:
- **Hue**: which colour family. Red, orange, yellow, green, blue, purple. Hue is only the "which one" part. "Red" is a hue; "pale pink" and "dark maroon" are both the *same hue* (red) with something else changed.
- **Saturation**: how vivid. A fully saturated colour is pure and strong; a low-saturation one is washed out, and with none left you get a grey.
- **Value**: how light or dark. This is the same question as "if I took a black-and-white photo, how light would this be?"

The everyday word "colour" mixes all three together. That is why it is hard to talk about: "a darker red" changes value, "a duller red" changes saturation, and "an orange-er red" changes hue. In this course, **hue** means only the family, and **colour** means the whole thing.

```figure
renderer: colour-chips
params: { colours: ["#e62600", "#e66045", "#e6998a", "#e6c9c3"], chipW: 12, chipH: 14, gap: 2, bg: "#2a2f45" }
caption: Same hue (red), less and less saturation: from vivid to washed-out.
scale: 4
---
renderer: colour-chips
params: { colours: ["#ff2a00", "#bf2000", "#801500", "#400b00"], chipW: 12, chipH: 14, gap: 2, bg: "#2a2f45" }
caption: Same hue (red), same saturation, less and less value: from light to dark.
scale: 4
---
renderer: colour-chips
params: { colours: ["#ff0000", "#ffff00", "#00ff00", "#00ffff", "#0000ff", "#ff00ff"], chipW: 8, chipH: 14, gap: 2, bg: "#2a2f45" }
caption: Six different hues, all at full saturation. They look equally strong, but they are not equally light. That is the next section.
scale: 4
```

Most people do not think in these three terms, and that is fine. The habit to build is one question you ask before any other: **"is this light or dark?"**, as if the colour were grey.

## Value {#value}
Value is how light a colour looks, with the colour taken away. Imagine a photo turned to grey: the grey of each colour is its value.

Here is the surprise. Colours that look equally strong are **not** equally light. Pure yellow is a very light colour; pure blue is a very dark one, even though both are at full strength. The eye sees yellow, green and cyan as light, and blue and purple as dark.

```figure
renderer: value-bars
params: { bg: "#808080", bars: ["#ffff00", "#0000ff", "#ff0000", "#00ff00"] }
caption: Four colours at full strength.
scale: 5
---
renderer: value-bars
params: { bg: "#808080", bars: ["#ffff00", "#0000ff", "#ff0000", "#00ff00"], grey: true }
caption: The same picture in grey. Yellow and green are light; red is in the middle; blue is dark. That is value.
scale: 5
```

Do not take that on trust. Here is the same row of strong colours as a **grey toggle** (a button that swaps each colour for the grey of the same value, and back). Press it and watch yellow jump to almost white while blue sinks to almost black.

```demo
widget: grey-toggle
params: { colours: ["#ffff00", "#00ffff", "#00ff00", "#ff8000", "#ff0000", "#0000ff"], names: ["Yellow", "Cyan", "Green", "Orange", "Red", "Blue"] }
```

And side by side, each colour with its grey directly under it. Look at how far each colour is from the grey under it: the grey under yellow is close to white, and the grey under blue is close to black.

```figure
renderer: colour-chips
params: { colours: ["#ffff00", "#00ffff", "#00ff00", "#ff8000", "#ff0000", "#0000ff"], chipW: 12, chipH: 14, gap: 2, bg: "#2a2f45", greyBelow: true }
caption: Top row: strong colours. Bottom row: the grey of each one, same value. Yellow, cyan and green land high; red lands in the middle; blue lands low.
scale: 5
```

So when you compare two colours, do not ask which is "brighter" or "stronger" (both look strong). Ask which would be the **lighter grey**.

Nobody can do that cold on day one, and you are not expected to. Start with four anchors you can remember, and fill in the rest by comparing:

| Anchor | Value | How to remember it |
|---|---|---|
| **Yellow** | Very light | It is the colour of the sun and of light bulbs. Nearly white. |
| **Green, cyan** | Light | Leaves in sunlight, a bright sea. |
| **Red, orange** | Middle | Red is about the grey of mid-grey; orange is a step lighter. |
| **Blue, purple** | Dark | Night sky, deep water. |

Then use the helpers: the toggle above, a grey patch next to the colour, and the **Show in grey (G)** button in the drills. Every time you check, your guess gets better.

## Measuring value: OKLab lightness {#oklab}
To measure value with a number, the course uses **OKLab lightness**, written **L**. Where does that name come from? OKLab is not a program and not a place: it is a **colour model**, a mathematical recipe that turns a colour into three numbers. It was published in 2020 by an engineer, Björn Ottosson, as an improvement on older recipes. The "Lab" in the name is old shorthand for the three numbers: **L** for lightness, and two others (called a and b) for where the colour sits between green and red and between blue and yellow. We only use L.

The "OK" is there because earlier recipes were not accurate enough: they said two colours were equally light when your eye disagreed. OKLab was tuned against data about how people see, so **equal steps in L look like equal steps in lightness**. That is exactly what you want for value. L runs from 0% (black) to 100% (white).

A few readings, so the numbers mean something:

- Black: 0%
- Mid-dark grey (#484848): 40%
- Middle grey (#808080): 60%
- Light grey (#bebebe): 80%
- White: 100%

Two things to notice. First, the middle grey on a computer screen is about **60%**, not 50%: screens store brightness in a way that is not even to the eye, and L corrects for that. Second, pure hues land all over the scale:

- Yellow: 97%
- Cyan: 91%
- Green: 87%
- Orange: 73%
- Magenta: 70%
- Red: 63%
- Blue: 45%

Yellow is almost as light as white. Blue is darker than middle grey. Red sits just above it.

You will not be asked to calculate L. The drills only ask you to compare colours and to estimate roughly (within about 15%), and the rules of thumb above are enough: yellow, cyan and green are light; orange and magenta are medium-light; red is medium; blue and deep purple are dark. Mixing in white raises L and mixing in black lowers it.

```figure
renderer: colour-chips
params: { colours: ["#ffff00", "#00ffff", "#00ff00", "#ff8000", "#ff00ff", "#ff0000", "#0000ff", "#800080"], chipW: 7, chipH: 14, gap: 1, bg: "#2a2f45" }
caption: Eight hues, sorted from lightest to darkest by L: yellow, cyan, green, orange, magenta, red, blue, purple.
scale: 4
---
renderer: colour-chips
params: { colours: ["#f4f4f4", "#e0e0e0", "#d3d3d3", "#a8a8a8", "#9f9f9f", "#888888", "#565656", "#4d4d4d"], chipW: 7, chipH: 14, gap: 1, bg: "#2a2f45" }
caption: The same eight in grey. The row steps down smoothly: value is the order you see here.
scale: 4
```

### Do not confuse it with the "V" in HSV
Many colour pickers describe a colour with hue, saturation and **V** (HSV). That V is only the strength of the strongest colour channel, not how light the colour looks. Yellow (#ffff00) and blue (#0000ff) both have V = 100%, yet yellow's L is 97% and blue's is 45%. Use V to *pick* colours if you like, but judge *value* by the grey.

### How to check value in practice {#check}
- **Squint**, or look at the picture from far away. Yes, really: painters have done it for centuries. Narrowing your eyes lets in less light and blurs fine detail, so the small bits melt together and only the big lights and darks are left. If a shape disappears when you squint, it was held up by hue or detail alone. You get the same effect by stepping back from the screen, or by taking your glasses off if you wear them.
- **Convert to grey** and look. The next lesson shows exactly how in Aseprite.
- **Compare against known greys.** If you are unsure whether a colour is lighter than middle grey, put a #808080 patch next to it.
- **In the Pixel Drills value drills**, the question "Which grayscale version is this colour picture?" shows a colour picture and asks you to pick its grey from several options; that is the exact skill of predicting grey from colour. Press **G** (or the Show in grey button) to see every picture in grey. Looking before you answer counts as a hint, so try with your eye first; after you answer it is free, and shows you why. The slider drill also shows a strip of reference greys with their lightness values.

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
caption: Uneven: the 2nd and 3rd steps are almost the same grey, so the scale seems to lose a step.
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
