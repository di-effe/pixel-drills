---
id: action
title: Attacks, smears, sub-pixels and effects
---
## Attacks {#attacks}
An attack has three parts: **anticipation** (the wind-up), the **strike** (very fast, often one or two frames) and **recovery** (a slower return to the neutral pose).
- **Hold the wind-up.** A longer anticipation tells the player what is coming. For a fast enemy it can be a single frame.
- **Make the strike short.** The fewer the frames, the harder the hit feels.
- **Keep the recovery readable.** It is where the player gets the chance to react.

```figure
renderer: pixel-art
params: { art: [".k..................", "..k.................", "...k.sss............", "....ksss............", ".....sss............", "......bbs...........", "......bb............", "......bb............", "......bb............", "......bb............", "......tt............", "......tt............", "......tt............", ".....t..t...........", ".....t..t...........", ".....t..t...........", "gggggggggggggggggggg", "...................."], palette: { s: "#f0c8a0", b: "#5b7fd1", t: "#6a5a8a", k: "#e8eef8", m: "#9ec8ff", g: "#3a3f58" } }
caption: Anticipation: the blade goes back. A wind-up the player can read.
scale: 8
---
renderer: pixel-art
params: { art: ["...........mmmmmm...", "...........mmmmmm...", ".....sss...mmmmmmm..", ".....sss....mmmmmm..", ".....sss.....mmmmm..", "......bbs....mmmmm..", "......bb.kk..mmmmm..", "......bb...kkmmmmm..", "......bb.....kkmmm..", "......bb.......kkm..", "......tt.........kk.", "......tt............", "......tt............", ".....t..t...........", ".....t..t...........", ".....t..t...........", "gggggggggggggggggggg", "...................."], palette: { s: "#f0c8a0", b: "#5b7fd1", t: "#6a5a8a", k: "#e8eef8", m: "#7aa8e0", g: "#3a3f58" } }
caption: Strike with a smear: one or two frames, very fast. The pale wedge is the smear.
scale: 8
---
renderer: pixel-art
params: { art: ["....................", "....................", ".....sss............", ".....sss............", ".....sss............", "......bbs...........", "......bb.s..........", "......bb.s..........", "......bb..s.........", "......bb..s.........", "......tt...k........", "......tt....k.......", "......tt....k.......", ".....t..t....k......", ".....t..t.....k.....", ".....t..t...........", "gggggggggggggggggggg", "...................."], palette: { s: "#f0c8a0", b: "#5b7fd1", t: "#6a5a8a", k: "#e8eef8", m: "#9ec8ff", g: "#3a3f58" } }
caption: Recovery: a slower return. This is where the player can react.
scale: 8
```

## Smears {#smears}
A **smear** stretches a fast-moving part across the frames it travels through, so the eye sees a blur of motion. In a sword slash, one frame draws the blade as a curved wedge.
- Use one or two smear frames, not more.
- Keep the colours of the object, not a flat blur.
- Smears are for fast motion only. Slow parts are drawn as they are.

## Sub-pixel animation {#subpixel}
When a motion is smaller than a pixel, you cannot move a shape. Instead you change the colour of its edge pixels: a slightly lighter or darker pixel suggests the shape moved half a pixel.
- It is useful for breathing, small bobbing and slow movement.
- It works best on shapes with a soft shading ramp.
- The change must be a step in the ramp, not a random colour.

```figure
renderer: pixel-art
params: { art: ["............", "............", "............", "....mffm....", "...mffffm...", "...ffffff...", "...ffffff...", "...mffffm...", "....mffm....", "............", "............", "............"], palette: { f: "#f2d16b", m: "#b89a48", l: "#6a5a3a" }, pad: 1 }
caption: Frame 1: a disc.
scale: 12
---
renderer: pixel-art
params: { art: ["............", "............", "............", "....lfffl...", "....fffff...", "...lfffffl..", "...lfffffl..", "....fffff...", "....lfffl...", "............", "............", "............"], palette: { f: "#f2d16b", m: "#b89a48", l: "#6a5a3a" }, pad: 1 }
caption: Frame 2: roughly the same disc, moved about half a pixel to the right. No pixel moved a whole step: the edge pixels changed colour instead.
scale: 12
```

## Boiling {#boiling}
**Boiling** is unwanted flicker: pixels of a still shape change from frame to frame. It happens when you redraw each frame by hand without a shared base.
- Copy the parts that do not move.
- Change only the pixels that belong to the motion.
- Check it by playing the loop at 1x.

```figure
renderer: pixel-art
params: { art: [".xxxxxx.", "xxxxxxxx", "xxxxxxxx", "xxxxxxxx", ".xxxxxx."], palette: { x: "#9a7ac0", o: "#ff6e5a" } }
caption: Frame 1 of a shape that should be still.
scale: 14
---
renderer: pixel-art
params: { art: ["oxxxxx..", "xxxxxxxx", "xxxxxxxx", "xxxxxxxx", ".xxxxxxo"], palette: { x: "#9a7ac0", o: "#ff6e5a" } }
caption: Frame 2, redrawn by hand: two corner pixels were added (red) and one went missing at the top right. Played in a loop, the edge flickers (boiling).
scale: 14
---
renderer: pixel-art
params: { art: [".xxxxxx.", "xxxxxxxx", "xxxxxxxx", "xxxxxxxx", ".xxxxxx."], palette: { x: "#9a7ac0", o: "#ff6e5a" } }
caption: Frame 2, copied from frame 1: nothing flickers.
scale: 14
```

## Effects {#fx}
Dust, sparks, hits and explosions are short animations of their own.
- **Few frames, fast.** Three to six frames at 50 to 80 ms is enough.
- **Start bright, end dark.** A hit flash is the lightest colour for one frame, then the effect fades through the ramp. Many effects also grow as they fade, as in the explosion ring below: a small bright flash, then a bigger, darker ring.
- **Keep them clear of the gameplay.** An effect must not hide the character or the enemy.

```figure
renderer: pixel-art
params: { art: ["...........", "...........", "...........", "...........", ".....a.....", "....aaa....", ".....a.....", "...........", "...........", "...........", "..........."], palette: { a: "#ffffff", b: "#ffe066", c: "#e0883a", d: "#7a3a2a" } }
caption: Frame 1: bright, small.
scale: 12
---
renderer: pixel-art
params: { art: ["...........", "...........", "...........", "...bbbbb...", "...b...b...", "...b...b...", "...b...b...", "...bbbbb...", "...........", "...........", "..........."], palette: { a: "#ffffff", b: "#ffe066", c: "#e0883a", d: "#7a3a2a" } }
caption: Frame 2: grows.
scale: 12
---
renderer: pixel-art
params: { art: ["...........", "....ccc....", "..ccccccc..", "..c.....c..", ".cc.....cc.", ".cc.....cc.", ".cc.....cc.", "..c.....c..", "..ccccccc..", "....ccc....", "..........."], palette: { a: "#ffffff", b: "#ffe066", c: "#e0883a", d: "#7a3a2a" } }
caption: Frame 3: bigger, darker.
scale: 12
---
renderer: pixel-art
params: { art: ["....ddd....", "..ddddddd..", ".dd.....dd.", ".d.......d.", "dd.......dd", "dd.......dd", "dd.......dd", ".d.......d.", ".dd.....dd.", "..ddddddd..", "....ddd...."], palette: { a: "#ffffff", b: "#ffe066", c: "#e0883a", d: "#7a3a2a" } }
caption: Frame 4: fades out. Four frames in all.
scale: 12
```
