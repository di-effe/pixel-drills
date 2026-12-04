---
id: palettes
title: Palettes, harmony and temperature
---
A **palette** is the set of colours you allow yourself in one piece or one game. Choosing it on purpose makes everything look like it belongs together.

## Warm and cool {#temperature}
**Temperature** is how warm or cool a hue feels. Hues near orange and red-orange feel warmest. Hues near blue and cyan feel coolest. Greens, yellows and purples sit in between.

Temperature is **relative**. A purple looks cool beside orange and warm beside blue. Use it to separate planes and moods: warm light and cool shadow, a warm character on a cool background.

```figure
renderer: colour-chips
params: { colours: ["#e63d2e", "#e67a2e", "#e6b82e", "#6be62e", "#2ee6a8", "#2ea8e6", "#2e2ee6", "#a82ee6"], chipW: 12, chipH: 22, gap: 2, bg: "#2a2f45" }
caption: From the warmest hues (orange-red, left) through yellow and green to the coolest (cyan and blue). Purple, at the far right, sits in between again.
scale: 5
```

## Colour harmony {#harmony}
A **harmony** is a way of picking hues that go together, using the colour wheel:
- **Analogous**: neighbouring hues on the wheel (say within 60 degrees of each other). Calm and easy.
- **Complementary**: two hues opposite each other (180 degrees apart). Strong contrast. Use one as the main colour and the other as an accent.
- **Triadic**: three hues evenly spaced, 120 degrees apart. Lively and balanced, but easy to overdo.
- **Split-complementary**: one hue plus the two beside its opposite. Almost as strong as complementary, but easier to balance.

Harmonies describe hue only. Value and saturation still need control: even a perfect harmony fails if all colours share the same value.

```figure
renderer: pixel-art
params: { art: ["..........................", "........wwxxxaaabb........", "......vwwwxxxaaabbbc......", ".....vvvwwxxxaaabbccc.....", "....vvvvwwwxxaabbbcccd....", "...uuvvvvwwxxaabbcccddd...", "..uuuuvvv........ccddddd..", "..tuuuuv..........ddddde..", ".ttttuu............ddeeee.", ".ttttt..............eeeee.", ".ssstt..............eefff.", ".sssss..............fffff.", ".sssss..............fffff.", ".rrrrr..............ggggg.", ".rrrrr..............ggggg.", ".rrrqq..............hhggg.", ".qqqqq..............hhhhh.", ".qqqqpp............iihhhh.", "..qppppp..........jiiiih..", "..pppppoo........jjjiiii..", "...pppooonnmmllkkjjjjii...", "....pooonnnmmllkkkjjjj....", ".....ooonnmmmlllkkjjj.....", "......onnnmmmlllkkkj......", "........nnmmmlllkk........", ".........................."], palette: { a: "#f22424", b: "#f25824", c: "#f28b24", d: "#f2bf24", e: "#f2f224", f: "#bff224", g: "#8bf224", h: "#58f224", i: "#24f224", j: "#24f258", k: "#24f28b", l: "#24f2bf", m: "#24f2f2", n: "#24bff2", o: "#248bf2", p: "#2458f2", q: "#2424f2", r: "#5824f2", s: "#8b24f2", t: "#bf24f2", u: "#f224f2", v: "#f224bf", w: "#f2248b", x: "#f22458" } }
caption: The colour wheel. Hues run round in order. Opposite sides are complements.
scale: 7
---
renderer: colour-chips
params: { colours: ["#41bfd9", "#419ad9", "#4174d9", "#414ed9", "#5a41d9"], chipW: 16, chipH: 22, gap: 2, bg: "#2a2f45" }
caption: Analogous: five neighbouring hues, all within 60 degrees of each other. Calm.
scale: 5
---
renderer: colour-chips
params: { colours: ["#e68a2e", "#2e8ae6"], chipW: 24, chipH: 22, gap: 2, bg: "#2a2f45" }
caption: Complementary: opposite hues. Strong. Use one as the main colour and the other as the accent.
scale: 5
---
renderer: colour-chips
params: { colours: ["#e03838", "#38e038", "#3838e0"], chipW: 20, chipH: 22, gap: 2, bg: "#2a2f45" }
caption: Triadic: three hues, 120 degrees apart. Lively.
scale: 5
---
renderer: colour-chips
params: { colours: ["#e08c38", "#38e0e0", "#3838e0"], chipW: 20, chipH: 22, gap: 2, bg: "#2a2f45" }
caption: Split-complementary: one hue and the two beside its opposite.
scale: 5
```

## Limited palettes and shared ramps {#limits}
Pixel art gets its look from a **limited palette**: 8, 16 or 32 colours for a whole game. Fewer colours force clear decisions, and a shared palette makes sprites, tiles (small pictures repeated to cover a floor or wall) and backgrounds match.

Share ramps: instead of a new ramp for every object, let several objects use the same ramp (skin and wood might share one warm ramp). It saves colours and unifies the picture.

```figure
renderer: colour-chips
params: { colours: ["#22344c", "#395780", "#5682bf", "#6da5f2", "#4c261f", "#804033", "#bf604d", "#f27961", "#224c29", "#398045", "#56bf68", "#6df283", "#4c411f", "#806c33", "#bfa34d", "#f2ce61"], chipW: 10, chipH: 22, gap: 2, bg: "#2a2f45" }
caption: A 16-colour palette: four ramps of four steps. Every object in the game is drawn from these.
scale: 5
```

There is a large free collection of ready-made palettes on Lospec (a website with free palettes). You can use one as is, or take a few ramps from it. Credit the palette's author when you publish.

## Ready-made palettes to try {#library}
If you want a starting point, Pixel Drills has palettes of its own, in four styles and four sizes. Each is built from ramps, with even lightness steps and the hue shift from the last lesson: dark steps lean toward blue and purple, light steps toward yellow. Every colour was calculated for this course; none is copied from another palette.
- **Vivid**: saturated and bold. Good for action games.
- **Soft**: pastel and gentle. Good for calm or cosy games.
- **Muted**: earthy and dusty. Good for fantasy, survival and retro looks.
- **Night**: dark and cool. Good for dungeons and night scenes.

The sizes are **8, 16, 32 and 64 colours**. The first few colours of each palette are neutrals (greys), then come the hue ramps, each from dark to light. Smaller is not worse: a good 16-colour palette makes sprites match more easily than a 64-colour one, and you can always add more later.

To use one in Aseprite, press **Download .gpl** on the palette below, then click the palette options button (the three-line icon above the palette) and choose **Load Palette**, and pick the file. Other editors that read GIMP palettes (.gpl) can load it the same way. Or press **Copy hex codes** and paste the codes where your editor wants them. Both buttons work offline.

```figure
renderer: screenshot
params: { file: "aseprite/palette-options-menu.png", alt: "Aseprite's palette options menu with Edit Palette, Load Palette, Save Palette and New Palette from Sprite" }
caption: Aseprite's palette options menu (the three-line button above the palette). Load Palette reads a .gpl file.
```

```demo
widget: palette-library
```

These palettes share the licence of all course content (CC BY-SA 4.0, see the repository).
