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

**The focal point.** The eye goes first to the strongest local contrast. Put the highest contrast where you want the player to look, such as the character, a key item or a door. Keep contrast lower elsewhere.

```figure
renderer: pixel-art
params: { art: ["............................", "............................", "...aa........bb.......wwww..", "..aaaa......bbbb.....wwwwww.", "..aaaa......bbbb.....wwwwww.", "...aa........bb.......wwww..", "............................", "............................"], palette: { a: "#454d6e", b: "#4a5275", w: "#ffffff" } }
caption: Two shapes with low local contrast and one with the highest. The eye goes straight to the bright one.
scale: 8
```

## The grayscale test {#grayscale}
The **grayscale test** is the quickest check of value: turn the picture grey and look at it. In Aseprite there are two easy ways (it has no one-click "grayscale view"):
- **Without changing your art:** add a new layer on top, fill it with any mid grey, and set its blend mode to **Color** (double-click the layer to open its Properties). The layer now removes all colour and keeps only the light and dark underneath. Hide or delete the layer when you are done.
- **On a copy:** choose Sprite > Color Mode > Grayscale. This converts the whole sprite, so use it on a duplicate (File > Save As first), or undo with Ctrl+Z.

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
