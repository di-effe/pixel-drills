---
id: canvas-and-editor
title: Canvas sizes and your editor
---
Before the first pixel, two decisions: how big your art will be, and how your editor is set up. Both are quick, and both save hours later.

## Choosing sizes {#sizes}
The **canvas** is the grid you draw on; its size is the size of the finished picture. Game art sticks to a few sizes, usually powers of two: **8x8, 16x16, 32x32, 64x64**. These divide evenly into each other and into common screen sizes, so sprites, tiles (the repeated squares a level is built from, explained below) and the screen grid line up.

```figure
renderer: character
params: { heads: 2, view: front, h: 8 }
caption: 8 px tall. A head, a body and legs; the eyes are one dark line.
scale: 6
---
renderer: character
params: { heads: 3, view: front, h: 16 }
caption: 16 px tall. Two separate eyes and two legs fit.
scale: 6
---
renderer: character
params: { heads: 4, view: front, h: 32 }
caption: 32 px tall. Room for proportions and detail.
scale: 6
```

Smaller is not easier, it is different. At 8x8 every pixel is a big decision and there is no room for detail; at 64x64 there is room for everything, which means a lot more to draw and more ways to make a mess. **16x16 is the classic place to start**: big enough to read as a character or an item, small enough to finish in an evening.

Three sizes have to fit together:
- **Tile size.** A **tile** is a small square image the game repeats to build floors, walls and terrain. 16x16 is the most common choice.
- **Sprite size.** Characters and objects are usually measured in tiles: a 16x16 hero stands one tile tall, a 16x32 one two tiles tall.
- **View size.** The **view** is the part of the game world the player sees, in art pixels, such as 320x180. Divide it by the tile size to know how much world fits on screen: 320 / 16 = 20 tiles across, 180 / 16 = 11.25 tiles down. Then check that the view scales to the screens you care about by a whole number (the previous lesson).

```figure
renderer: tile-repeat
params: { n: 16, repeat: [4, 2] }
caption: One 16x16 grass tile repeated 4 across and 2 down: a 64x32 patch of ground.
scale: 4
```

Decide these sizes once, early, and keep them. Changing the tile size halfway through a project means redrawing everything.

## Setting up the editor {#setup}
Any pixel art editor works with this course. **Aseprite** is the reference here; **LibreSprite** (a free relative of an older Aseprite) has nearly the same menus, and **Pixelorama** (free) has the same features under slightly different names. Set these up once:

1. **A new sprite at the real size.** Make the canvas the size of the art, such as 16x16, never a big canvas you shrink later. Zoom in with the mouse wheel to draw.
2. **The pencil, with Pixel-perfect on.** The pencil draws hard single pixels with no blending. With **Pixel-perfect** ticked (a checkbox in the bar above the canvas while the pencil is active), the editor removes the extra corner pixels a freehand stroke leaves behind, so curves stay one pixel thick.
3. **A grid.** Turn on the pixel grid to see every pixel's edges at high zoom, and a grid at your tile size (16x16) to see the tile borders. Both are in the View menu.
4. **A preview at game scale.** Open the **Preview** window from the View menu and keep it at 1x or 2x while you draw zoomed in. Glance at it often.
5. **A palette.** Load or build a small palette before you start, and pick colours only from it. Aseprite can also lock a sprite to its palette (the **Indexed** colour mode, under Sprite > Color Mode), which makes it impossible to add a stray colour by accident.
6. **Tiled mode, for tiles.** **Tiled mode** (View > Tiled Mode) shows copies of the canvas around it, so you see the seams (places where the copies join badly) while you draw.
7. **A reference, if you use one.** A **reference layer** (Layer > New > New Reference Layer from File) holds an image you look at but do not draw on, and it is never exported.

```figure
renderer: pixel-art
params: { art: ["x.......", ".xx.....", "...x....", "....x...", "....x...", ".....xx.", ".......x"], palette: { x: "#f2d16b", o: "#ff6e5a" } }
caption: A pixel-perfect stroke: one pixel thick everywhere.
scale: 12
---
renderer: pixel-art
params: { art: ["x.......", "xxx.....", "..xx....", "...xx...", "....x...", ".....xxx", "......xx"], palette: { x: "#f2d16b", o: "#ff6e5a" } }
caption: The same stroke drawn freehand without it. The corner pixels make it look thicker in places.
scale: 12
```

## Exporting {#export}
Export your work as **PNG**. PNG stores every pixel exactly. JPG is made for photos: it blurs edges and shifts colours to save space, which ruins pixel art, so never use it.

Export at two sizes, for two jobs:
- **1x** (Resize 100% in Aseprite's Export dialog), the art at its real size. This is the file a game engine loads, and the file you drop into a Pixel Drills exercise: the checks count real pixels, so the exercise expects the canvas size it asked for.
- **A whole-number scale** such as 400%, for showing the art to people. A 16x16 sprite is too small to see on a web page; at 4x it is 64x64 and every pixel is a clean 4x4 square. Never use a fractional size like 250%: it makes uneven pixels, as the previous lesson showed.
