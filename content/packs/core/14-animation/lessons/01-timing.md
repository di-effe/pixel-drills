---
id: timing
title: Timing, spacing and cycles
---
Animation in pixel art is a few frames, each one drawn by hand. The choices that matter most are how many frames, how long each one stays, and where the object is in each frame.

## Frames and timing {#timing}
- **Frame rate and duration.** Game animations often play at 8 to 12 frames per second. Each frame has a duration, usually 80 to 120 ms. Hold a frame longer to emphasise a pose.
- **Fewer frames is fine.** A walk can be 4 to 8 frames. A blink can be 2. Do not add frames to a motion that already reads.
- **Timing sets the weight.** A heavy thing moves slowly and starts slowly. A light thing moves fast and stops fast.
- **Anticipation and follow-through.** Before a big action, a small move the other way (the wind-up). After it, parts like hair or a cape keep moving for a frame or two.
- **Squash and stretch.** A bouncing ball flattens at the contact and stretches in the air. At small sizes one pixel of squash is enough.

## Spacing and arcs {#spacing}
**Spacing** is the distance an object moves between frames. Even time with changing spacing gives easing.
- **Ease out and ease in.** A thrown or bouncing object is fast near the ground and slow near the top of its path. The spacing between frames is wide at the bottom and tight at the top.
- **Constant spacing looks mechanical.** An object that moves the same distance every frame looks like a machine or a lift.
- **Arcs.** Living things and thrown objects move on curves, not straight lines. Check that a hand, a foot or a ball follows a smooth arc through the frames.
- **Onion skin.** Show the frames before and after the current one at low opacity to see spacing and arcs while you draw.

## Cycles {#cycles}
A **cycle** is an animation that loops, such as an idle or a walk. The last frame must lead into the first without a jump or a repeated pose.
- **Do not repeat the first frame at the end.** It would hold the pose for twice as long.
- **Idle**: a gentle 2 to 4 frame loop, such as breathing. Move only a pixel or two, or it looks restless.
- **Walk**: contact, down, passing, up, then the same on the other leg. Four key poses per step, eight frames for a full cycle at the most.
