---
id: the-medium
title: Pixels, scale and the screen
---
Pixel art is a picture made one square at a time, on a grid small enough that every square counts. This page explains how those squares reach the player's screen without getting damaged on the way, and how to judge your work at the size the player will see it.

## What pixel art is {#what}
A **pixel** is one square of colour, the smallest dot an image is made of. In most pictures you never think about single pixels: a photo has millions of them. In **pixel art** the image is so small that you place each pixel on purpose. A coin might be 8 pixels wide; a whole character 16.

```figure
renderer: scaled-sprite
params: { sprite: coin, hue: 45, factor: 1 }
caption: An 8x8 coin, drawn with 5 colours. At its real size it is tiny.
scale: 4
---
renderer: scaled-sprite
params: { sprite: coin, hue: 45, factor: 1 }
caption: The same coin blown up. Every square is one pixel, placed by hand.
scale: 16
```

Two things make pixel art its own craft:
- **Deliberate placement.** At this size one pixel more or less changes the shape. A stray dark pixel on a face can read as a second eye.
- **A limited palette.** A **palette** is the set of colours a picture is allowed to use. Pixel art keeps it small (often 4 to 32 colours), so every colour has a job: the outline (the dark edge around a shape), shadow, light, and the highlight (the brightest spot).

## Art pixels and screen pixels {#scaling}
Your art has its own size, its **native resolution**: a sprite (a small picture of one character or object) of 16x16 pixels, or a whole game view of, say, 320x180. A screen has far more pixels than that. To show the art at a sensible size, the game **scales** it up: each art pixel is drawn as a square of several screen pixels.

The **scale** (or zoom) is how many screen pixels wide one art pixel becomes. At 3x, each art pixel becomes a 3x3 square of screen pixels, so a 16x16 sprite covers 48x48 screen pixels. The art does not change; only its size on screen does. At **1x** each art pixel is exactly one screen pixel: the art at its own size, which is also what a small sprite looks like in a game with no zoom.

**Use whole numbers only.** At 2x, 3x or 4x every art pixel gets exactly the same square, so the picture keeps its shape. At a fractional scale such as 1.5x, a pixel cannot be split in half: the scaler gives some art pixels 1 screen pixel and others 2 (at 2.5x, some get 2 and others 3). Rows and columns come out uneven, and lines that were clean in your editor turn lumpy.

```figure
renderer: scaled-sprite
params: { sprite: mushroom, hue: 0, factor: 2 }
caption: 2x, a whole number. Every art pixel is a 2x2 square.
scale: 10
---
renderer: scaled-sprite
params: { sprite: mushroom, hue: 0, factor: 1.5 }
caption: 1.5x. Art pixels alternate between 1 and 2 screen pixels wide. Look at the cap's outline and the stem.
scale: 10
---
renderer: scaled-sprite
params: { sprite: mushroom, hue: 0, factor: 2, smooth: true }
caption: 2x with smoothing. Neighbours are blended into new colours and every edge is blurred.
scale: 10
```

The third picture shows the other way to ruin pixel art: **smoothing**. Browsers, image viewers and game engines usually scale images by blending neighbouring pixels, which is right for photos and wrong for pixel art. Turn it off and use **nearest-neighbour** scaling, which simply repeats each pixel. On a web page that is the CSS rule `image-rendering: pixelated`; in a game engine it is the texture filter, explained just below.

What if the screen size is not a whole multiple of your game's size? Pick the **largest whole-number scale that fits**, and leave the rest of the screen as a border. A 320x180 game on a 1920x1080 screen fits exactly at 6x. On a 1366x768 laptop, 1366 / 320 = 4.27 and 768 / 180 = 4.27, so the game runs at 4x (1280x720) with a thin border. The border (often called black bars) is the price of keeping every pixel the same size, and players accept it.

### In a game engine: the texture filter {#filtering}
Game engines call an image they draw a **texture**. Whenever the engine draws a texture bigger or smaller than its real size, it has to decide the colour of every screen pixel from the art pixels underneath. The setting that decides how is the **texture filter** (or "filter mode"), and it usually comes in two kinds:

- **Linear** (also "bilinear"): each screen pixel blends the nearest art pixels. Smooth for photos and 3D textures, blurry for pixel art. Many engines use it by default, which is why sprites that are crisp in your editor can look soft in the game.
- **Point** (also "nearest" or "no filter"): each screen pixel copies the one art pixel it falls on. This is nearest-neighbour scaling, and it is what pixel art needs.

So if your sprites look blurry in the engine but crisp in the editor, check the texture filter first. In Unity it is the texture's **Filter Mode**, set to **Point (no filter)**. In Godot 4 it is the project setting **Default Texture Filter**, set to **Nearest**. Most other engines and frameworks have the same choice under a similar name. Then check the second cause: the game's scale should be a whole number (see above), or even point filtering gives uneven pixels.

## Judging at game scale {#zoom}
You draw zoomed in, at 10x or more, so you can see and click single pixels. But the player sees your sprite at 1x to 4x, in motion, next to everything else on screen. A detail that looks fine at 12x can turn into noise (a scatter of pixels that reads as nothing), or vanish, at game size.

```figure
renderer: scaled-sprite
params: { sprite: slime, hue: 120, factor: 1 }
caption: The slime at 1x, the size of the art itself.
scale: 1
---
renderer: scaled-sprite
params: { sprite: slime, hue: 120, factor: 1 }
caption: At 3x, a typical game scale.
scale: 3
---
renderer: scaled-sprite
params: { sprite: slime, hue: 120, factor: 1 }
caption: At 12x, the way you see it while drawing.
scale: 12
```

So keep a second view of your work at game scale while you draw, and look at it often. Most editors have a small **preview window** for exactly this. In Aseprite press **F7** (View > Preview > Preview) and set it to 100%. Every question in Pixel Drills has zoom buttons, from 1× (game scale) to Largest, and the **Z** key steps through them, for the same reason: judging at 1x is a skill, and it needs practice.

## One pixel size per scene {#density}
Every sprite in a scene should use the **same scale**, so that all the pixels in the scene are the same size on screen. This is the **pixel density** rule: one pixel size per scene. If the hero is drawn at 2x and a tree next to them at 3x, the tree's pixels are bigger than the hero's. The eye notices at once, even when it cannot say why: the scene looks pasted together. Pixel artists call these mismatched pixels **mixels** (mixed pixels).

```figure
renderer: mixed-scene
params: { w: 72, h: 30, groundY: 27, sky: "#3a4766", ground: "#2b3a26", sprites: [{ sprite: potion, hue: 200, k: 2, x: 4 }, { sprite: heart, hue: 350, k: 2, x: 24 }, { sprite: mushroom, hue: 20, k: 2, x: 44 }] }
caption: One scale (2x) for every sprite. The pixels match.
scale: 4
---
renderer: mixed-scene
params: { w: 72, h: 30, groundY: 27, sky: "#3a4766", ground: "#2b3a26", sprites: [{ sprite: potion, hue: 200, k: 2, x: 4 }, { sprite: heart, hue: 350, k: 3, x: 22 }, { sprite: mushroom, hue: 20, k: 2, x: 50 }] }
caption: The heart is at 3x. Its pixels are bigger than everyone else's.
scale: 4
```

The same rule covers resizing: if a sprite is too small, **redraw it** at the new size. Scaling it up by 2x inside your game art makes each of its pixels twice as big as the rest of the scene's, which creates mixels. Scaling it by a fraction is worse: it also makes uneven pixels.

The common exceptions are deliberate and stay consistent: a whole background layer drawn at a different scale for depth, or the menus and text drawn at a different scale from the game world.

## Rotating and resizing in the engine {#resampling}
A whole-number scale is easy for the engine: each art pixel becomes a square of screen pixels, nothing more. Most other changes are not. When an engine draws a sprite at a fractional size, shrinks it, or turns it by an angle, the old pixels no longer land neatly on the screen's pixel grid, so the engine has to work out a new set of pixels from the old ones. This is called **resampling**, and it always changes the art:

- With point (nearest) filtering, some pixels are doubled and others are dropped. Outlines break or get thicker in places, and lines turn jagged.
- With linear filtering, the result is blurred instead.

Only a few changes are exact, because every pixel lands on exactly one pixel: **flipping** (mirroring) a sprite, **quarter turns** (90, 180 and 270 degrees), and **whole-number scales**.

```figure
renderer: scaled-sprite
params: { sprite: key, hue: 40, factor: 3 }
caption: The key as drawn, at 3x.
scale: 4
---
renderer: scaled-sprite
params: { sprite: key, hue: 40, factor: 3, rotate: 90 }
caption: Turned 90 degrees. Every pixel lands on a pixel, so nothing is lost.
scale: 4
---
renderer: scaled-sprite
params: { sprite: key, hue: 40, factor: 3, rotate: 30 }
caption: Turned 30 degrees with point filtering. The engine picked new pixels; the outline has gaps and lumps.
scale: 4
```

This is why pixel art games rarely let the engine rotate their sprites. Common choices: **draw the turned frames by hand** (a sword swing drawn in three or four poses), use only flips and quarter turns, or keep engine rotation for small, fast things such as particles and spinning coins, where the damage is hard to see.
