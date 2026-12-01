---
id: icons
title: Icons and readability
---
Items such as potions, keys, swords, chests and books are shown small: often 16x16 or 32x32 pixels, in a crowded inventory. An icon has one job. The player must know what it is at a glance.

## Silhouette first {#silhouette}
Draw the outer shape before anything else. A potion is a round body with a narrow neck. A key is a ring, a shaft and teeth. If you fill the shape with one flat colour and still recognise it, the silhouette works. Details only help once the silhouette does.

```figure
renderer: pixel-art
params: { art: ["................", "................", "......xxxx......", ".....xccccx.....", ".....xccccx.....", "......xggx......", ".....xggggx.....", "....xllllggx....", "...xlwllggggx...", "...xlllgggggx...", "..xlllggggggdx..", "...xlggggggdx...", "...xggggggddx...", "....xggggddx....", ".....xggddx.....", "......xxxx......"], palette: { x: "#1b1b24", g: "#cc52a3", l: "#fa96d9", d: "#802662", w: "#ffffff", c: "#c9a86a" } }
caption: A potion: a round body with a narrow neck and a cork.
scale: 10
---
renderer: pixel-art
params: { art: ["................", "................", "......xxxx......", ".....xccccx.....", ".....xccccx.....", "......xggx......", ".....xggggx.....", "....xllllggx....", "...xlwllggggx...", "...xlllgggggx...", "..xlllggggggdx..", "...xlggggggdx...", "...xggggggddx...", "....xggggddx....", ".....xggddx.....", "......xxxx......"], palette: { x: "#1b1b24", g: "#cc52a3", l: "#fa96d9", d: "#802662", w: "#ffffff", c: "#c9a86a" }, silhouette: true }
caption: Filled with one flat colour it is still a potion: the silhouette works.
scale: 10
---
renderer: pixel-art
params: { art: ["................", "...xxxx.........", "..xkkkkx........", ".xkkkkkkx.......", ".xkkxxkkx.......", ".xkkxxkkx.......", ".xkkkkkkx.......", "..xkkkkkx.......", "...xxxxxkx......", "........xkx.....", ".........xkxx...", "..........xkkx..", "..........xxkkx.", ".........xkxxkx.", "..........xdxx..", "...........x...."], palette: { x: "#1b1b24", k: "#e6c04a", d: "#a8872a" } }
caption: A key: a ring, a shaft and teeth.
scale: 10
---
renderer: pixel-art
params: { art: ["................", "...xxxx.........", "..xkkkkx........", ".xkkkkkkx.......", ".xkkxxkkx.......", ".xkkxxkkx.......", ".xkkkkkkx.......", "..xkkkkkx.......", "...xxxxxkx......", "........xkx.....", ".........xkxx...", "..........xkkx..", "..........xxkkx.", ".........xkxxkx.", "..........xdxx..", "...........x...."], palette: { x: "#1b1b24", k: "#e6c04a", d: "#a8872a" }, silhouette: true }
caption: The key as a silhouette.
scale: 10
```

## Readability at small sizes {#readability}
At 16x16 there are about 250 pixels in total. Spend them on a few big decisions:
- **Value contrast first.** A wide value range separates the highlight, the body and the shadow. If an icon goes flat in grey, it will go flat in play.
- **One idea per icon.** A single main colour, one accent colour, one highlight. Extra colours fight for attention.
- **A clear edge.** A dark or selectively coloured outline keeps the icon from melting into the slot behind it.
- **Exaggerate.** The potion neck is longer, the sword hilt is bigger and the key teeth are wider than real life. Small things need big features.

```figure
renderer: pixel-art
params: { art: ["................", "................", "......xxxx......", ".....xccccx.....", ".....xccccx.....", "......xggx......", ".....xggggx.....", "....xllllggx....", "...xlwllggggx...", "...xlllgggggx...", "..xlllggggggdx..", "...xlggggggdx...", "...xggggggddx...", "....xggggddx....", ".....xggddx.....", "......xxxx......"], palette: { x: "#1b1b24", g: "#cc52a3", l: "#fa96d9", d: "#802662", w: "#ffffff", c: "#c9a86a" } }
caption: A wide value range: highlight, body and shadow are clearly different.
scale: 10
---
renderer: pixel-art
params: { art: ["................", "................", "......xxxx......", ".....xccccx.....", ".....xccccx.....", "......xggx......", ".....xggggx.....", "....xllllggx....", "...xlwllggggx...", "...xlllgggggx...", "..xlllggggggdx..", "...xlggggggdx...", "...xggggggddx...", "....xggggddx....", ".....xggddx.....", "......xxxx......"], palette: { x: "#3a3550", g: "#7a5a8a", l: "#8a6a98", d: "#6a4a7a", w: "#9a7aa8", c: "#8a7a6a" } }
caption: All the colours squeezed into one value range: the same icon goes flat.
scale: 10
```

```figure
renderer: pixel-art
params: { art: ["................", "................", "............x...", "...........xbx..", "..........xbx...", ".........xbx....", "........xbx.....", ".......xbx......", "....x.xbx.......", "...xkxbx........", "....xkx.........", "...xwxkx........", "..xwx.x.........", ".xwx............", "xkx.............", ".x.............."], palette: { x: "#1b1b24", b: "#cfd8e8", s: "#8a96b0", k: "#e6c04a", w: "#8a5a36" } }
caption: Realistic proportions: a thin blade and a small hilt. At this size they nearly vanish.
scale: 10
---
renderer: pixel-art
params: { art: ["................", "................", "............xx..", "...........xbbx.", "..........xbsx..", ".........xbsx...", "..x.....xbsx....", ".xkx...xbsx.....", "..xkx.xbsx......", "...xkxbsx.......", "....xksx........", "...xwxkx........", "..xwx.xkx.......", ".xwx...xkx......", "xkx.....x.......", ".x.............."], palette: { x: "#1b1b24", b: "#cfd8e8", s: "#8a96b0", k: "#e6c04a", w: "#8a5a36" } }
caption: Exaggerated: a thicker blade and a bigger crossguard. It reads at once.
scale: 10
```

Always judge the icon at 1x, next to the other icons it will sit with, and on the background it will be used on.
