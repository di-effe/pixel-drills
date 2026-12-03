---
id: small-scale
title: Faces, palette and small sizes
---
## Small sizes {#small}
At 16x16 the face is two dark pixels, and the body is a few blocks of colour. That is enough.
- **Eyes**: one or two pixels. Place them a little below the middle of the head. Moving them one pixel changes the mood completely.
- **Skip the nose and mouth.** At this size they only create noise. A single pixel of a different colour can suggest a mouth at 32 px.
- **Exaggerate.** Make the hands, feet and head a little bigger than real, and use clear shapes for clothes.
- **Outline**: a one pixel dark outline helps the character stand out from the ground. Use it consistently.

```figure
renderer: character
params: { h: 16, heads: 3 }
caption: A 16x16 character: the face is one dark pixel for each eye, nothing else.
scale: 10
```

## Palette budget {#palette}
- **Keep it small.** A character often fits in 6 to 10 colours: skin, hair, two clothes colours, a dark outline, plus a shade of each.
- **One main colour per part.** Skin, hair, shirt and trousers each get their own ramp of one to three steps.
- **Share ramps.** If the hero and the enemies share a skin ramp, the palette stays small and the world looks one.
- **Distinct values.** Neighbouring parts (shirt and trousers, hair and skin) should differ in value, not only hue, so that the character reads in greyscale.
- **Stand out from the background.** The main colour of a character should not be the main colour of the level it is in.

```figure
renderer: colour-chips
params: { colours: ["#f2b385", "#bf8760", "#734b22", "#4774b2", "#284773", "#6d4d8c", "#432d59", "#1b1b24"], chipW: 16, chipH: 22, gap: 2, bg: "#2a2f45" }
caption: An 8-colour character palette: two skin steps, one hair, two shirt steps, two trousers steps and the outline.
scale: 5
```
