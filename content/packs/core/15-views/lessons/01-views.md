---
id: views
title: Camera views
---
A game picks one **camera view** and every picture in it must follow that view. The view decides which faces of an object you can see.

## The four common views {#views}
- **Side view**: the camera looks straight at the side. You see the front face only, as a flat shape standing on a ground line. Platformers and fighting games use it.
- **Top-down**: the camera looks straight down. You see the top face only. Walls and trees show only their tops, which is hard to read, so many games avoid the pure form.
- **Three-quarter** (the view of many top-down adventure games): the camera looks down at a slight angle. You see the top face and the front face, both as plain rectangles, one above the other.
- **Isometric**: the camera looks at the corner of the object from above. You see the top, the left face and the right face. The top is a rhombus (a diamond shape), and the slanted edges follow a 2:1 slope.

```figure
renderer: crate
params: { view: side }
caption: Side view: the front face only.
scale: 5
---
renderer: crate
params: { view: top-down }
caption: Top-down: the top face only.
scale: 5
---
renderer: crate
params: { view: three-quarter }
caption: Three-quarter: the top and the front, as two rectangles.
scale: 5
---
renderer: crate
params: { view: isometric }
caption: Isometric: the top, left and right faces.
scale: 5
```

## Isometric pixel lines {#isometric}
A true isometric edge is at about 30 degrees. In pixel art the standard is **2:1**: every row of the line is exactly 2 pixels long.
- A clean 2:1 line has equal runs of 2. A single 3 or 1 among them is a jaggy.
- Edges that should be parallel must use the same runs, so the faces of a box line up.
- A 1:1 line (45 degrees) is clean too, but it belongs to another projection and does not blend with 2:1 edges.
- Make the top rhombus twice as wide as it is tall.

```figure
renderer: lines-figure
params: { runs: [2, 2, 2, 2, 2, 2] }
caption: A clean 2:1 line: every run is 2.
scale: 10
---
renderer: lines-figure
params: { runs: [2, 2, 3, 2, 2, 2], markRun: 2 }
caption: A jaggy: one run of 3 among the 2s.
scale: 10
---
renderer: lines-figure
params: { runs: [1, 1, 1, 1, 1, 1, 1, 1] }
caption: A 1:1 line: clean, but a different projection. It does not blend with 2:1 edges.
scale: 10
```

## Do not mix views {#mixing}
A scene with a side-view tree next to a top-down house looks like a mistake. Keep one view for the world.
- The ground and the buildings must be in the same view as the characters.
- It is acceptable to cheat on purpose: a three-quarter game often draws the player and the walls as flat fronts and gets away with it. Do it consistently.
- Small icons, the UI and menus may use their own view, as they are not part of the world.

```figure
renderer: crate
params: { view: three-quarter }
caption: One view for the world: everything is three-quarter.
scale: 5
---
renderer: crate
params: { view: side }
caption: A side-view crate beside a three-quarter one: it looks like a mistake.
scale: 5
```
