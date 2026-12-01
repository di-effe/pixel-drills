import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import { ANIM_TRAIL, animColours, ballRef, bumpFrame, planHop, type Hop } from '../render/anim';

const LESSON = 'm14-animation/lessons/01-timing.md';

/**
 * Animation drills on one hopping ball (see render/anim.ts):
 *  - `anim-wrong-frame` (`anim-scrub`): one frame sits off the arc; watch the loop and find it.
 *  - `anim-order-frames` (`order`): the frames of one hop, shuffled; put them in playing order.
 * Both need an interior frame (not a ground contact) to be the odd one, so squash never gives the answer away.
 */
const FRAMES: Record<number, [number, number]> = { 1: [7, 8], 2: [7, 9], 3: [8, 10], 4: [8, 10], 5: [9, 11] };
/** How far the odd frame is moved off the arc (px): obvious at 1, subtle at 5. */
const DELTA: Record<number, number> = { 1: 7, 2: 6, 3: 5, 4: 4, 5: 3 };

function hopFor(rng: Rng, difficulty: Difficulty): Hop {
  const [lo, hi] = FRAMES[difficulty]!;
  return planHop(rng.int(lo, hi), rng.int(6, 9), rng.int(16, 26));
}

export const animWrongFrame: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const hop = hopFor(rng, difficulty);
  const n = hop.frames.length;
  const k = rng.int(2, n - 3); // not next to the contacts: those have the squash, and the ends have little room
  const delta = DELTA[difficulty]! * (rng.chance(0.5) ? 1 : -1);
  const bad = bumpFrame(hop, k, delta);
  const { bg, fg, ground } = animColours(rng);
  const frames = bad.frames.map((f, i) => ({ id: `f${i}`, image: ballRef(hop, f, bg, fg, ground) }));
  const moved = Math.abs(bad.frames[k]!.cy - hop.frames[k]!.cy);
  const perOption: Record<string, string> = {};
  frames.forEach((f, i) => {
    if (i !== k) perOption[f.id] = `Frame ${i + 1} sits on the arc: the ball moves by a steady, smoothly changing step from the frame before it. The odd frame is where the ball jumps off that path.`;
  });
  return {
    id: `${ctx.source}:anim-wrong-frame:${seed}`,
    skill: ['anim.timing', 'anim.principles'],
    type: 'anim-scrub',
    difficulty,
    prompt: 'A ball hops across the screen. **One frame is off the arc.** Watch the loop, then pick the frame that breaks the motion.',
    payload: { frames, fps: 6 },
    answer: `f${k}`,
    hint: 'Pause the preview and follow the ball from frame to frame. The steps should shrink toward the top of the hop and grow toward the bottom, with no frame jumping up or down out of line.',
    explain: {
      correct: `Frame ${k + 1} was moved ${Math.round(moved)} px ${delta < 0 ? 'up' : 'down'} off the arc. A bounce follows a parabola: even frames in time give wide spacing at the bottom (fast) and tight spacing at the top (slow). A frame off that curve reads as a stutter when played.`,
      perOption,
      lessonRef: `${LESSON}#spacing`,
    },
    provenance: { generatorId: 'anim-wrong-frame', seed, params: { difficulty, frames: n, odd: k, delta } },
  };
};

export const animOrderFrames: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const hop = hopFor(rng, difficulty);
  // Fewer frames to sort than the animation has: a run of 4-6 consecutive frames, so the sorting stays small.
  const count = Math.min(hop.frames.length, difficulty <= 2 ? 4 : difficulty <= 4 ? 5 : 6);
  const start = rng.int(0, hop.frames.length - count);
  const { bg, fg, ground } = animColours(rng);
  const items = hop.frames.slice(start, start + count).map((f, i) => ({ id: `f${i}`, image: ballRef(hop, f, bg, fg, ground) }));
  const shuffled = rng.shuffle(items);
  const perOption: Record<string, string> = {};
  items.forEach((it, i) => { perOption[it.id] = `This frame is number ${i + 1} of ${items.length} in the playing order. The ball travels from left to right, and its height follows the arc: it rises while the steps shrink, then falls while they grow.`; });
  return {
    id: `${ctx.source}:anim-order-frames:${seed}`,
    skill: ['anim.timing', 'anim.cycles'],
    type: 'order',
    difficulty,
    prompt: 'These frames of a hopping ball are shuffled. Put them in **playing order**, first frame first.',
    payload: { items: shuffled, first: 'first frame', last: 'last frame' },
    answer: items.map((it) => it.id),
    hint: 'The ball hops from left to right. Start with the leftmost ball and follow the arc.',
    explain: {
      correct: 'The ball moves steadily across the screen while its height follows an arc. Reading position and spacing together tells you the order, which is what an animator checks when scrubbing a timeline.',
      perOption,
      lessonRef: `${LESSON}#spacing`,
    },
    provenance: { generatorId: 'anim-order-frames', seed, params: { difficulty, count, start } },
  };
};

/**
 * `anim-arc-check` (`pick-correct`): the frame positions of one hop drawn as a spacing chart (onion skin of dots).
 * A real bounce is a parabola sampled at even times: wide gaps at the bottom, tight gaps at the apex.
 * The wrong charts: constant gaps (a mechanical lift, no ease) and the opposite easing (floaty: slow at the ground).
 */
export const animArcCheck: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const hop = hopFor(rng, difficulty);
  const n = hop.frames.length, apex = rng.int(16, 26);
  const { bg, fg, ground } = animColours(rng);
  const base = hop.frames.map((f) => f.cx);
  const chart = (shape: (t: number) => number) => ({
    renderer: ANIM_TRAIL,
    params: { w: hop.w, h: hop.h, groundY: hop.groundY, bg, fg, ground, points: base.map((x, i) => ({ x: Math.round(x * 100) / 100, y: Math.round((hop.groundY - 1 - apex * shape(i / (n - 1))) * 100) / 100 })) },
  });
  const opts = rng.shuffle([
    { id: 'parabola', image: chart((t) => 4 * t * (1 - t)) },
    { id: 'linear', image: chart((t) => 1 - Math.abs(2 * t - 1)) },
    { id: 'floaty', image: chart((t) => (t < 0.5 ? (2 * t) ** 2 : (2 * (1 - t)) ** 2)) },
  ]);
  return {
    id: `${ctx.source}:anim-arc-check:${seed}`,
    skill: ['anim.timing', 'anim.principles'],
    type: 'pick-correct',
    difficulty,
    prompt: 'Each chart shows where a bouncing ball is in every frame of one hop (one dot per frame). Which chart has the **spacing of a real bounce**?',
    payload: { options: opts.map((o) => ({ id: o.id, image: o.image })) },
    answer: 'parabola',
    hint: 'A ball moves fastest near the ground and slowest at the top of the hop. Where should the dots be far apart, and where close together?',
    explain: {
      correct: 'The dots are far apart near the ground (the ball is fast) and bunch up near the top (the ball slows down and turns). This is ease in and ease out, and it follows gravity.',
      perOption: {
        linear: 'The vertical steps are all the same size, so the ball rises and falls at a constant speed. It looks like a lift, not a bounce. Real motion eases in and out around the top.',
        floaty: 'Here the dots bunch up near the ground and spread out near the top: the easing is the wrong way round. The ball seems to float up and then slam down with no weight.',
      },
      lessonRef: `${LESSON}#spacing`,
    },
    provenance: { generatorId: 'anim-arc-check', seed, params: { difficulty, frames: n, apex } },
  };
};
