---
id: contrast-and-readability
title: Contrast and readability
---
**Contrast** is the difference in value between two things next to each other. It decides what the eye sees first and whether a shape can be read.

## Local and global contrast {#contrast}
**Global contrast** is the spread of the whole picture, from its darkest value to its lightest. **Local contrast** is the difference between neighbours: a sprite and its background, one part of a sprite and the next.

Both matter. A picture with plenty of global contrast can still have a sprite that vanishes, if the sprite and its own background have the same value. A pair of colours with different hues but the same value (a red on a green, say) is nearly invisible in grey, and it often vibrates in a way that is hard to look at.

```figure
renderer: value-bars
params: { bg: "#169e43", bars: ["#e04638", "#e04638", "#e04638", "#e04638"] }
caption: A red on a green: clear in colour.
scale: 5
---
renderer: value-bars
params: { bg: "#169e43", bars: ["#e04638", "#e04638", "#e04638", "#e04638"], grey: true }
caption: The same picture in grey. The two have the same value, so the bars disappear.
scale: 5
```

### Why a difference in hue alone is a weak edge {#hue-edge}
The red and the green above have different hues, so in colour you can tell them apart. But their lightness is the same: both measure 61% on the OKLab lightness scale from the last lesson. That has real consequences:
- **The eye finds edges mostly through light and dark.** The part of vision that traces outlines and shapes responds strongly to differences in lightness, and only weakly to differences in hue. With no lightness gap, the boundary looks soft and unsure, even though the colours are clearly different.
- **The edge shimmers.** Where two strong hues of equal lightness meet, the border seems to vibrate or blur. That is tiring to look at and a poor choice for something the player must read quickly.
- **Anything that removes colour removes the edge.** A player with colour-blindness, a dim screen, a bright room, or a washed-out display sees the same lightness, so the shape may vanish.
- **At small sizes it is worse.** A pixel sprite is only a few pixels wide. There is no room for a soft edge.

So a colour pair can be "different" and still be a weak edge. Strong contrast needs a **lightness gap**, and a hue difference is a bonus on top of it. The fix is not a stronger hue; it is a lighter or darker one.

```figure
renderer: value-bars
params: { bg: "#169e43", bars: ["#e04638", "#e04638", "#e04638", "#e04638"] }
caption: Same hue difference, same lightness (61% and 61%): a weak edge.
scale: 5
---
renderer: value-bars
params: { bg: "#0b5a24", bars: ["#e04638", "#e04638", "#e04638", "#e04638"] }
caption: Same red, but the green is darker (41%, a gap of about 20 points): the bars stand out clearly.
scale: 5
---
renderer: value-bars
params: { bg: "#0b5a24", bars: ["#e04638", "#e04638", "#e04638", "#e04638"], grey: true }
caption: In grey the second picture still reads, because the lightness gap is still there.
scale: 5
```

Rule of thumb: if two neighbouring colours are within about 10 points of lightness, treat their edge as weak. Check with the grey view, and widen the gap when the edge matters (a character on its background, a key item, the player's own sprite).

**The focal point.** The eye goes first to the strongest local contrast. Put the highest contrast where you want the player to look, such as the character, a key item or a door. Keep contrast lower elsewhere.

```figure
renderer: pixel-art
params: { art: ["............................", "............................", "...aa........bb.......wwww..", "..aaaa......bbbb.....wwwwww.", "..aaaa......bbbb.....wwwwww.", "...aa........bb.......wwww..", "............................", "............................"], palette: { a: "#454d6e", b: "#4a5275", w: "#ffffff" } }
caption: Two shapes with low local contrast and one with the highest. The eye goes straight to the bright one.
scale: 8
```

## The grayscale test {#grayscale}
The **grayscale test** is the quickest check of value: turn the picture grey and look at it. In Aseprite there are two easy ways (it has no one-click "grayscale view"):
- **Without changing your art:** add a new layer on top, fill it with any mid grey, and set its blend mode to **Color**: with the layer selected, choose Layer > Properties (or press F2) and set Mode to Color. The layer now removes all colour and keeps only the light and dark underneath. Hide or delete the layer when you are done.
- **On a copy:** choose Sprite > Color Mode > Grayscale. This converts the whole sprite, so use it on a duplicate (File > Save As first), or undo with Ctrl+Z.

```figure
renderer: screenshot
params: { file: "aseprite/layer-properties-color.png", alt: "Aseprite's Layer Properties window with Mode set to Color" }
caption: Aseprite, Layer > Properties (F2). Mode is set to Color on a grey layer.
---
renderer: screenshot
params: { file: "aseprite/layer-blend-modes.png", alt: "The list of blend modes in Aseprite, with Color selected, near the bottom after Hue and Saturation" }
caption: The Mode list. Color is near the bottom, after Hue and Saturation and before Luminosity.
---
renderer: screenshot
params: { file: "aseprite/sprite-color-mode.png", alt: "Aseprite's Sprite menu with the Color Mode submenu open: RGB Color, Grayscale, Indexed, More Options" }
caption: Aseprite, Sprite > Color Mode. Grayscale converts the whole sprite, so use a copy.
```

Other editors have a similar trick: a "desaturate" command (it removes all colour) or a grey layer in a "color" blend mode. Then ask:
- Can I still read every shape?
- Is the focal point still the focal point?
- Do any two neighbouring colours turn into the same grey?

If something fails in grey, fix it with value, not with a stronger hue. Colour can only add to a picture that already works in grey.

```figure
renderer: value-bars
params: { bg: "#4a5a8a", bars: ["#d9c26a", "#d9c26a", "#d9c26a", "#d9c26a"] }
caption: Strong value contrast: it reads in colour and in grey.
scale: 5
---
renderer: value-bars
params: { bg: "#4a5a8a", bars: ["#d9c26a", "#d9c26a", "#d9c26a", "#d9c26a"], grey: true }
caption: In grey it still reads: yellow is light, blue is dark.
scale: 5
```

**Training your eye to predict the grey.** You can learn to guess what a colour picture will look like in grey, and the Practice drills ask for it. Work in three steps:
1. Name the lightest and the darkest object in the colour picture (yellow, green and cyan are usually light; blue and purple are dark).
2. Rank the rest between them.
3. Look for the grey picture that keeps the same ranking, and the same size of gaps. Ignore small differences in the greys; look for the one that gets the order wrong.

If two grey options look the same, the difference is small on purpose. Compare the *relationship* between two objects (which one is lighter, and by how much) instead of the absolute grey.

Also check at 1×. Contrast that is clear when zoomed in can still fail at the size the player sees.

## Positive and negative space {#space}
**Positive space** is the object. **Negative space** is the empty area around and between its parts. Both are shapes, and the eye reads them together. A gap between an arm and a body is negative space, and it is what lets the arm read as separate.

Keep negative space deliberate: leave a gap where parts should separate, and fill it where parts should merge. When you cannot read a shape, look at the negative space; it often shows the problem faster.

```figure
renderer: character
params: { heads: 4, view: front, silhouette: true }
caption: Legs almost touching: the positive space is nearly one block.
scale: 9
---
renderer: character
params: { heads: 4, view: front, spread: 4, legGap: 2, silhouette: true }
caption: A gap of negative space between the legs, and between the arms and the body: the parts read as separate.
scale: 9
```
