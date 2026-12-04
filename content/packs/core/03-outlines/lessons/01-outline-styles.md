---
id: outline-styles
title: Outline styles
---
An outline is a line around the edge of a sprite. It separates the sprite from its background and decides how heavy or soft it feels. There are three main choices, and each one is a trade-off.

## Styles {#styles}
- **No outline.** The edge is just the colour of the form (the object or shape you are drawing). It looks soft and blends with the scene, but it needs strong value contrast (a clear difference in lightness) against the background, or the sprite dissolves.
- **Black (or near-black) outline.** One dark colour all the way round. It reads on any background and gives a bold, graphic look. On a bright, saturated (strongly coloured) sprite it can feel heavy, like a cut-out sticker.
- **Coloured outline.** A dark colour taken from the sprite's own palette (the set of colours it uses), usually the darkest end of its ramp (a short row of colours from dark to light), often hue-shifted (its hue nudged a little, explained in the Colour module). It is softer than black and keeps the sprite's colours together, at the cost of a little contrast.

```figure
renderer: outline-form
params: { form: sphere, lamp: top-left, style: none, hue: 130 }
caption: No outline: soft, but it needs contrast with the background.
scale: 5
---
renderer: outline-form
params: { form: sphere, lamp: top-left, style: black, hue: 130 }
caption: Black: bold and readable anywhere, a little heavy.
scale: 5
---
renderer: outline-form
params: { form: sphere, lamp: top-left, style: coloured, hue: 130 }
caption: Coloured: the darkest tone of its own ramp. Softer.
scale: 5
---
renderer: outline-form
params: { form: sphere, lamp: top-left, style: selout, hue: 130 }
caption: Selective: lighter where the light hits the edge.
scale: 5
```

Whatever you pick, use the same style on every sprite that shares a scene. Mixing black outlines and no outlines in one picture looks like two different games.

An outer outline also costs space. A 16 px sprite with a 1 px outline has 14 px left inside. Plan the size with the outline included.

## Selective outlines {#selout}
A **selective outline** (sel-out) changes colour along the edge. On the side facing the light the outline is lighter, close to the colour of the form there. On the shadow side it stays dark. The outline stops being a separate line and starts to look like part of the lit form.

The rule: **the outline follows the light**. If the light is at the top-left, the top and left edges are lighter and the bottom and right edges are darkest. If the outline's light side disagrees with the shading, the sprite looks lit from two places at once.

```figure
renderer: outline-form
params: { form: sphere, lamp: top-left, style: selout, hue: 200 }
caption: Correct. The lamp is at the top-left. The shading is lightest there, and so is the outline. The outline is darkest on the opposite side, at the bottom-right.
scale: 6
---
renderer: outline-form
params: { form: sphere, lamp: top-left, style: selout, outlineLamp: bottom-right, hue: 200 }
caption: Wrong. The shading still says the lamp is at the top-left, but the outline is lightest at the bottom-right, the opposite side. The sphere looks lit from two places at once.
scale: 6
```

The trade-off: on the lit side the outline is lighter, so against a bright background that edge loses contrast. Check your sel-out on the backgrounds the sprite will actually be seen on.

Sel-out works best on larger sprites. At 8×8 or 16×16 the edge pixels are so few that a plain dark outline reads more clearly.
