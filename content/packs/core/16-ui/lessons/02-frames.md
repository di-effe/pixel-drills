---
id: frames
title: Frames, panels and icons
---
## Nine-slice frames {#nine-slice}
Dialogue boxes and buttons come in many sizes, but you cannot draw each one. A **9-slice** frame solves that: you draw one small frame, and the game cuts it into nine parts (four corners, four edges, a centre).
- **Corners** are copied as they are, never stretched.
- **Edges** repeat their middle pixels along the side.
- **The centre** repeats its middle pixel or colour.
- The result has the same border thickness on every side, at any size.
- **Never scale the whole frame.** It makes the border thicker on one axis and breaks the pixels.
- **Never tile the whole frame**: the corners would appear in the middle of the box.
- Keep the edges simple: a pattern on an edge must repeat cleanly, with a period that fits the repeat.

```figure
renderer: ui-frame
params: { mode: nine, w: 12, h: 12 }
caption: The source frame: one small drawing.
scale: 10
---
renderer: ui-frame
params: { mode: nine, w: 48, h: 24 }
caption: 9-slice: the corners are copied, the edges and the centre repeat. The border stays the same thickness.
scale: 6
```

```figure
renderer: ui-frame
params: { mode: stretch, w: 48, h: 24 }
caption: Scaling the whole frame: the border is thick on one axis and thin on the other.
scale: 6
---
renderer: ui-frame
params: { mode: tile, w: 48, h: 24 }
caption: Tiling the whole frame: the corners appear inside the box.
scale: 6
```

## Panels and contrast {#panels}
- A panel should be a calm, low-contrast fill so that the text on it stands out.
- Use a dark border and a lighter inner line to give a button some form.
- Show state (hover, pressed, disabled) with value changes, not only with colour.

```figure
renderer: pixel-art
params: { art: [".xxxxxxxxxxxx.", "xiiiiiiiiiiiix", "xiffffffffffix", "xiffffffffffix", "xiffffffffffix", "xxxxxxxxxxxxxx"], palette: { x: "#14101f", i: "#8fa8ff", f: "#3a3f66" } }
caption: Normal.
scale: 9
---
renderer: pixel-art
params: { art: [".xxxxxxxxxxxx.", "xiiiiiiiiiiiix", "xiffffffffffix", "xiffffffffffix", "xiffffffffffix", "xxxxxxxxxxxxxx"], palette: { x: "#14101f", i: "#c8d6ff", f: "#5a64a0" } }
caption: Hover: lighter.
scale: 9
---
renderer: pixel-art
params: { art: [".xxxxxxxxxxxx.", "xiiiiiiiiiiiix", "xiffffffffffix", "xiffffffffffix", "xiffffffffffix", "xxxxxxxxxxxxxx"], palette: { x: "#14101f", i: "#5a6aa0", f: "#262a4a" } }
caption: Pressed: darker.
scale: 9
---
renderer: pixel-art
params: { art: [".xxxxxxxxxxxx.", "xiiiiiiiiiiiix", "xiffffffffffix", "xiffffffffffix", "xiffffffffffix", "xxxxxxxxxxxxxx"], palette: { x: "#2a2a33", i: "#55555e", f: "#3a3a44" } }
caption: Disabled: low contrast, grey.
scale: 9
```

## UI icons {#icons}
- Icons are small (8x8 to 16x16). Use a bold silhouette and one or two colours.
- Draw them all at the same size, with the same outline and the same light.
- Do not rely on colour alone. A red and a green icon must also differ in shape or value.

```figure
renderer: pixel-art
params: { art: [".xx.xx.", "xxxxxxx", "xxxxxxx", ".xxxxx.", "..xxx..", "...x..."], palette: { x: "#e04638" } }
caption: A red heart...
scale: 12
---
renderer: pixel-art
params: { art: [".xx.xx.", "xxxxxxx", "xxxxxxx", ".xxxxx.", "..xxx..", "...x..."], palette: { x: "#26a64a" } }
caption: ...and a green heart: only the hue differs. Some players cannot tell them apart.
scale: 12
---
renderer: pixel-art
params: { art: ["...x...", "...x...", "xxxxxxx", "...x...", "...x..."], palette: { x: "#26a64a" } }
caption: A green plus: the shape differs as well, so it never depends on colour alone.
scale: 12
```
