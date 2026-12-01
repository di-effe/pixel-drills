---
id: when-and-where
title: When and where to anti-alias
---
AA is a tool, not a rule. Whether to use it depends on where the sprite will appear.

## When not to {#when-not}
Do not anti-alias against a background you do not control. The in-between pixels are a blend of the shape and **one** background colour. On any other background they show up as a halo of the wrong colour. Sprites that move across varied backgrounds, such as characters and items, are better left with hard edges, or with AA only inside the shape (between two of the sprite's own colours).

Other reasons to skip AA:
- **Tiny sprites.** At 8x8 or 16x16 every pixel counts, and an AA pixel can be a large fraction of the shape. Clean, hard edges read better.
- **Strict palettes.** AA needs extra colours. A tight palette may not have them to spare.
- **Style.** Many games use a deliberately crisp look. Use AA consistently, or not at all.

AA works well on backgrounds, large static scenery, UI, and big sprites that sit on one known colour.

## AA and outlines {#outline}
With an outline, AA goes **between the outline and the background**, or between the outline and the fill, on the notches of the outline's stair-steps. You can also soften the outline's own steps by using a colour between the outline colour and what it touches.

Two cautions:
- If the outline is **dark** and the sprite is used on varied backgrounds, skip the outer AA, or the dark outline gets a pale halo.
- **Inner** AA (between the outline and the fill) is safe on any background, since it never touches the background.

Apply AA after the shape and the outline are right. AA does not fix a bad curve: first make the run lengths smooth, then add AA.
