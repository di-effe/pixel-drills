---
id: mockup
title: Planning a one-screen game mockup
---
The capstone puts every earlier module to work in one picture: a single game screen with tiles, a character, enemies, items and a HUD. It is also a test bed for your own game: if the assets look right together here, they will look right in the engine.

## Plan first {#plan}
- **Pick the rules before you draw.** Choose one view (side, top-down or three-quarter), one pixel size, one palette of 16 to 24 colours and one light direction. Write them down.
- **Choose the sizes.** For example 16x16 tiles, 16x16 characters, 8x8 items and a 5x7 font, on a 160x144 screen.
- **Block it in.** Place flat-colour shapes for the ground, the character, two enemies and the HUD first. Check that the layout reads.
- **Then refine.** Add shading, outlines and details one layer at a time, from background to foreground.

```figure
renderer: pixel-art
params: { art: ["hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh", "hhhhwwwwwwhhhhhhhhhhhhhhhhhhhhhhhhwwwwwwhhhh", "hhhhwwwwwwhhhhhhhhhhhhhhhhhhhhhhhhwwwwwwhhhh", "hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "sssssssssppsssssssssssssssssssssssssssssssss", "sssssssssppsssssssssssssssssssssssssssssssss", "sssssssssppsssssssssssssssssssssssssssssssss", "ssssssssppppssssssssssssssssssssssssssssssss", "ssssssssppppssssssssssssssssssssssssssssssss", "ssssssssppppsssssssssssseeeessssssffffssssss", "ssssssssppppsssssssssssseeeessssssffffssssss", "ssssssssppppsssssssssssseeeessssssffffssssss", "ssssssssppppsssssssssssseeeessssssffffssssss", "ssssssssppppssssssccsssseeeessssssffffssssss", "ssssssssppppssssssccsssseeeessssssffffssssss", "gggggggggggggggggggggggggggggggggggggggggggg", "gggggggggggggggggggggggggggggggggggggggggggg", "gggggggggggggggggggggggggggggggggggggggggggg", "gggggggggggggggggggggggggggggggggggggggggggg", "gggggggggggggggggggggggggggggggggggggggggggg", "gggggggggggggggggggggggggggggggggggggggggggg", "gggggggggggggggggggggggggggggggggggggggggggg", "gggggggggggggggggggggggggggggggggggggggggggg"], palette: { s: "#9ec8ee", g: "#3a6a3a", h: "#1f1b2e", w: "#f0f0f5", p: "#4a6ae0", e: "#d6483a", f: "#a04ac0", c: "#f2d16b" } }
caption: A block-in: flat shapes for the HUD, the ground, the hero, two enemies and a coin. If this does not read, shading will not save it.
scale: 8
---
renderer: pixel-art
params: { art: ["hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh", "hhhhwwwwwwhhhhhhhhhhhhhhhhhhhhhhhhwwwwwwhhhh", "hhhhwwwwwwhhhhhhhhhhhhhhhhhhhhhhhhwwwwwwhhhh", "hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "sssssssssppsssssssssssssssssssssssssssssssss", "sssssssssppsssssssssssssssssssssssssssssssss", "sssssssssppsssssssssssssssssssssssssssssssss", "ssssssssppppssssssssssssssssssssssssssssssss", "ssssssssppppssssssssssssssssssssssssssssssss", "ssssssssppppsssssssssssseeeessssssffffssssss", "ssssssssppppsssssssssssseeeessssssffffssssss", "ssssssssppppsssssssssssseeeessssssffffssssss", "ssssssssppppsssssssssssseeeessssssffffssssss", "ssssssssppppssssssccsssseeeessssssffffssssss", "ssssssssppppssssssccsssseeeessssssffffssssss", "gggggggggggggggggggggggggggggggggggggggggggg", "gggggggggggggggggggggggggggggggggggggggggggg", "gggggggggggggggggggggggggggggggggggggggggggg", "gggggggggggggggggggggggggggggggggggggggggggg", "gggggggggggggggggggggggggggggggggggggggggggg", "gggggggggggggggggggggggggggggggggggggggggggg", "gggggggggggggggggggggggggggggggggggggggggggg", "gggggggggggggggggggggggggggggggggggggggggggg"], palette: { s: "#7a8aa8", g: "#4a5a6a", h: "#14101f", w: "#ffffff", p: "#ffffff", e: "#ffffff", f: "#ffffff", c: "#ffffff" } }
caption: The same layout in value only: the gameplay layer is clearly lighter than the background, so the hero, the enemies and the items are found at once.
scale: 8
```

## Consistency checklist {#checklist}
- **View**: every object uses the same camera view.
- **Light**: highlights and cast shadows come from the same side.
- **Palette**: shared ramps for materials, a limited count, no stray colours.
- **Scale**: one pixel size, and sizes that fit together (the hero is not smaller than a coin).
- **Outline**: one style for all sprites.
- **Value**: the gameplay layer is clearly lighter or darker than the background.

```figure
renderer: pixel-art
params: { art: ["hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh", "hhhhwwwwwwhhhhhhhhhhhhhhhhhhhhhhhhwwwwwwhhhh", "hhhhwwwwwwhhhhhhhhhhhhhhhhhhhhhhhhwwwwwwhhhh", "hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssssssss", "sssssssssppsssssssssssssssssssssssssssssssss", "sssssssssppsssssssssssssssssssssssssssssssss", "sssssssssppsssssssssssssssssssssssssssssssss", "ssssssssppppssssssssssssssssssssssssssssssss", "ssssssssppppssssssssssssssssssssssssssssssss", "ssssssssppppsssssssssssseeeessssssffffssssss", "ssssssssppppsssssssssssseeeessssssffffssssss", "ssssssssppppsssssssssssseeeessssssffffssssss", "ssssssssppppsssssssssssseeeessssssffffssssss", "ssssssssppppssssssccsssseeeessssssffffssssss", "ssssssssppppssssssccsssseeeessssssffffssssss", "gggggggggggggggggggggggggggggggggggggggggggg", "gggggggggggggggggggggggggggggggggggggggggggg", "gggggggggggggggggggggggggggggggggggggggggggg", "gggggggggggggggggggggggggggggggggggggggggggg", "gggggggggggggggggggggggggggggggggggggggggggg", "gggggggggggggggggggggggggggggggggggggggggggg", "gggggggggggggggggggggggggggggggggggggggggggg", "gggggggggggggggggggggggggggggggggggggggggggg"], palette: { s: "#7a8aa8", g: "#7a8aa8", h: "#7a8aa8", w: "#7a8aa8", p: "#8a9ab0", e: "#8a9ab0", f: "#8a9ab0", c: "#8a9ab0" } }
caption: A value failure: the hero, the enemies and the coin have almost the same value as the background. They vanish.
scale: 8
```

## Review {#review}
- View the mockup at 1x and in greyscale.
- Look for tile seams and repeated patterns.
- Find the hero, the enemies and the items in two seconds. If you cannot, change the background first.
- Export the review packet (the text the app copies for you to paste into a chat) and ask for a critique of what you cannot judge yourself.
