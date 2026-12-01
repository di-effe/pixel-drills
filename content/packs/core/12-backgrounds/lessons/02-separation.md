---
id: separation
title: Keeping the gameplay readable
---
## Separation {#separation}
The player, the enemies and the items must stand out from the background. This is the **gameplay layer**, and it always has priority.
- **Value, not hue.** Separate the gameplay layer by value. A red figure on a green hill of the same value disappears in greyscale, and for players with colour vision deficiency.
- **Calm backgrounds.** Keep the background low in contrast and low in saturation. Save the strongest values and colours for things the player acts on.
- **Avoid the values of the gameplay layer.** If the hero is mid-grey in value, keep the ground behind them clearly lighter or darker.
- **Quiet detail near the action.** Busy texture directly behind a sprite makes its edge hard to read. Put the detail in the far layers or at the edges of the screen.
- **Test it.** View the scene in greyscale and at 1x. If you lose the figure, change the background, not the figure.

```figure
renderer: hills
params: { mode: single, near: "#169e43", hero: "#e04638", sky: "#9ec8ee", w: 40, h: 28 }
caption: A red hero on a green hill. It reads in colour.
scale: 8
---
renderer: hills
params: { mode: single, near: "#169e43", hero: "#e04638", sky: "#9ec8ee", w: 40, h: 28, grey: true }
caption: The same scene in grey: the hero and the hill have the same value, so the hero disappears.
scale: 8
---
renderer: hills
params: { mode: single, near: "#0c5a28", hero: "#e04638", sky: "#9ec8ee", w: 40, h: 28, grey: true }
caption: Fixed by changing the background value (a darker hill), not the hero. Now it reads in grey too.
scale: 8
```

## Foreground layers {#foreground}
A layer in front of the player (grass, branches, fog) adds depth, but it hides the action. Keep it at the edges, keep it dark and simple, and never put it over a jump or an enemy the player must see.
