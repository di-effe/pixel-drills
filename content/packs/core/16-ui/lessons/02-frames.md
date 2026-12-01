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

## Panels and contrast {#panels}
- A panel should be a calm, low-contrast fill so that the text on it stands out.
- Use a dark border and a lighter inner line to give a button some form.
- Show state (hover, pressed, disabled) with value changes, not only with colour.

## UI icons {#icons}
- Icons are small (8x8 to 16x16). Use a bold silhouette and one or two colours.
- Draw them all at the same size, with the same outline and the same light.
- Do not rely on colour alone. A red and a green icon must also differ in shape or value.
