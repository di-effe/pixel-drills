---
id: sets
title: Item sets
---
Icons rarely live alone. An inventory, a shop or a loot screen shows many at once. They need to look like one project.

## One light, one palette {#sets}
Pick one light direction for the whole set, for example from the top left, and keep it for every icon. Highlights go on the same side and cast shadows fall on the same side. Mixed lamps are the most visible way for a set to look pasted together.

```figure
renderer: pixel-art
params: { art: ["................", "................", "......xxxx......", ".....xccccx.....", ".....xccccx.....", "......xggx......", ".....xggggx.....", "....xllllggx....", "...xlwllggggx...", "...xlllgggggx...", "..xlllggggggdx..", "...xlggggggdx...", "...xggggggddx...", "....xggggddx....", ".....xggddx.....", "......xxxx......"], palette: { x: "#1b1b24", g: "#cc5252", l: "#fa9696", d: "#802626", w: "#ffffff", c: "#c9a86a" } }
caption: Lit from the top left.
scale: 9
---
renderer: pixel-art
params: { art: ["................", "................", "......xxxx......", ".....xccccx.....", ".....xccccx.....", "......xggx......", ".....xggggx.....", "....xllllggx....", "...xlwllggggx...", "...xlllgggggx...", "..xlllggggggdx..", "...xlggggggdx...", "...xggggggddx...", "....xggggddx....", ".....xggddx.....", "......xxxx......"], palette: { x: "#1b1b24", g: "#528fcc", l: "#96c8fa", d: "#265380", w: "#ffffff", c: "#c9a86a" } }
caption: Lit from the top left.
scale: 9
---
renderer: pixel-art
params: { art: ["................", "................", "......xxxx......", ".....xccccx.....", ".....xccccx.....", "......xggx......", ".....xggggx.....", "....xllllggx....", "...xlwllggggx...", "...xlllgggggx...", "..xlllggggggdx..", "...xlggggggdx...", "...xggggggddx...", "....xggggddx....", ".....xggddx.....", "......xxxx......"], palette: { x: "#1b1b24", g: "#52cc66", l: "#96faa7", d: "#268035", w: "#ffffff", c: "#c9a86a" } }
caption: Lit from the top left.
scale: 9
---
renderer: pixel-art
params: { art: ["................", "................", "......xxxx......", ".....xccccx.....", ".....xccccx.....", "......xggx......", ".....xggggx.....", "....xddddggx....", "...xddddggggx...", "...xdddgggggx...", "..xdddgggggglx..", "...xdgggggglx...", "...xggggggllx...", "....xggggllwx...", ".....xggllxx....", "......xxxx......"], palette: { x: "#1b1b24", g: "#a352cc", l: "#d996fa", d: "#622680", w: "#ffffff", c: "#c9a86a" } }
caption: Lit from the bottom right: this icon does not belong to the set.
scale: 9
```

Pick one palette or a small number of shared ramps. Several icons can reuse the same ramps, such as one for metal, one for wood and one for cloth. A colour that appears in only one icon draws the eye to it.

Keep the same level of detail, the same outline style and the same size and pixel density (every pixel drawn at the same scale). A highly detailed icon next to a flat one breaks the set, even when the colours match.

## Perspective {#perspective}
Choose one viewing angle for the set. Most icon sets use a front view, or a slightly raised front view where the top of an object is visible. Do not mix a straight side view with a top-down one. A chest seen from above and a sword seen from the side look as if they come from two different games.

```figure
renderer: crate
params: { view: three-quarter }
caption: A raised front view.
scale: 6
---
renderer: crate
params: { view: top-down }
caption: Top-down.
scale: 6
---
renderer: crate
params: { view: side }
caption: Straight side view.
scale: 6
```
