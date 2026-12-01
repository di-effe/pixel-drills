---
id: contrast-and-readability
title: Contrast and readability
---
**Contrast** is the difference in value between two things next to each other. It decides what the eye sees first and whether a shape can be read.

## Local and global contrast {#contrast}
**Global contrast** is the spread of the whole picture, from its darkest value to its lightest. **Local contrast** is the difference between neighbours: a sprite and its background, one part of a sprite and the next.

Both matter. A picture with plenty of global contrast can still have a sprite that vanishes, if the sprite and its own background have the same value. A pair of colours with different hues but the same value (a red on a green, say) is nearly invisible in grey, and it often vibrates in a way that is hard to look at.

**The focal point.** The eye goes first to the strongest local contrast. Put the highest contrast where you want the player to look, such as the character, a key item or a door. Keep contrast lower elsewhere.

## The grayscale test {#grayscale}
To check value, turn the picture grey (most editors have a desaturate or grayscale view, or you can put a grey layer set to "color" mode on top). Then ask:
- Can I still read every shape?
- Is the focal point still the focal point?
- Do any two neighbouring colours turn into the same grey?

If something fails in grey, fix it with value, not with a stronger hue. Colour can only add to a picture that already works in grey.

Also check at 1×. Contrast that is clear when zoomed in can still fail at the size the player sees.

## Positive and negative space {#space}
**Positive space** is the object. **Negative space** is the empty area around and between its parts. Both are shapes, and the eye reads them together. A gap between an arm and a body is negative space, and it is what lets the arm read as separate.

Keep negative space deliberate: leave a gap where parts should separate, and fill it where parts should merge. When you cannot read a shape, look at the negative space; it often shows the problem faster.
