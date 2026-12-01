---
id: text
title: Pixel fonts and HUD text
---
Text is the part of the screen the player reads the most. At pixel sizes every glyph (a letter or digit) is a handful of pixels, so a few rules matter a lot.

## Pixel fonts {#fonts}
- **Sizes.** Common sizes are 3x5 (digits and capitals only, very small) and 5x7 (a full alphabet, with descenders on a separate row). Pick one size and use it everywhere.
- **Spacing.** Leave at least one empty column between glyphs, or neighbours merge into blobs. Between lines, leave at least one empty row.
- **Whole pixels only.** Never scale a font by a non-integer factor, and never blur or smooth it.
- **Distinct shapes.** Letters that look alike, such as 0 and O, 1 and I, 5 and S, 8 and B, need a visible difference (a slash or a dot) in a small font.
- **Test it.** Type the alphabet and some numbers, view it at 1x, and look for pairs you can confuse.

```figure
renderer: pixel-text
params: { text: "012345", gap: 1 }
caption: 3x5 digits with one empty column between glyphs: clear.
scale: 9
---
renderer: pixel-text
params: { text: "012345", gap: 0 }
caption: No gap: neighbours merge into blobs.
scale: 9
```

## HUD readability {#hud}
A HUD (heads-up display: score, health and other information drawn over the game) sits over gameplay that moves and changes colour.
- **Value contrast first.** Text must be much lighter or darker than whatever is behind it, in value, not only in hue.
- **Outline, shadow or panel.** A one-pixel dark outline (or a drop shadow, or a plain panel behind the text) keeps text readable on any backdrop.
- **Stay out of the action.** Put the HUD at the edges. Do not cover the characters or the enemies.
- **Keep it small and calm.** Few colours, flat shapes, no animation unless it carries information.

```figure
renderer: pixel-text
params: { text: "2480", on: busy }
caption: Plain text over a busy backdrop: it gets lost.
scale: 10
---
renderer: pixel-text
params: { text: "2480", on: busy, outline: true }
caption: The same text with a one-pixel dark outline: readable on any backdrop.
scale: 10
```
