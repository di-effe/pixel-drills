import type { QuestionTypeDef } from '../core/registry';
import { drawToCanvas } from '../render/buffer';
import { renderImage, type ImageRef } from '../render/image-ref';
import { el } from '../ui/dom';
import { pixelFigure } from '../ui/figure';
import { digitIndex, sameAnswer } from './shared';

/**
 * `anim-scrub`: a frame strip plus a playable, looping preview; identify the wrong frame.
 * payload = { frames: { id, image: ImageRef }[], fps }     answer = the wrong frame's id
 * Keys 1-9 pick a frame, P plays/pauses. Playback starts paused for people who prefer reduced motion.
 * Wrong picks are explained via `explain.perOption[<frame id>]`.
 */
export interface AnimScrubPayload { frames: { id: string; image: ImageRef }[]; fps: number }

export const animScrub: QuestionTypeDef = {
  id: 'anim-scrub',
  check: sameAnswer,
  mount(host, q, ui) {
    const p = q.payload as AnimScrubPayload;
    const bufs = p.frames.map((f) => renderImage(f.image));
    const preview = el('canvas', { class: 'px-main anim-preview', role: 'img', 'aria-label': 'Animation preview' });
    let frame = 0, timer: ReturnType<typeof setInterval> | undefined;
    const caption = el('p', { class: 'note', 'aria-live': 'off' }, '');
    const scale = (): number => (ui.zoomLarge() ? Math.max(1, Math.floor(Math.min(384 * (ui.zoomFactor?.() ?? 1), window.innerWidth - 56) / bufs[0]!.width)) : 1);
    const draw = (): void => {
      drawToCanvas(preview, bufs[frame]!, scale());
      caption.textContent = `Frame ${frame + 1} of ${bufs.length}`;
    };
    const playBtn = el('button', { type: 'button', class: 'tool-btn', onclick: () => toggle() }, '');
    function playing(): boolean { return timer !== undefined; }
    function syncBtn(): void { playBtn.textContent = playing() ? 'Pause (P)' : 'Play (P)'; playBtn.setAttribute('aria-pressed', String(playing())); }
    function toggle(): void {
      if (playing()) { clearInterval(timer); timer = undefined; }
      else timer = setInterval(() => {
        if (!preview.isConnected) { clearInterval(timer); timer = undefined; return; } // question closed
        frame = (frame + 1) % bufs.length; draw();
      }, 1000 / p.fps);
      syncBtn();
    }
    ui.onZoom(draw);
    draw(); syncBtn();
    if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) toggle();

    const buttons = p.frames.map((f, i) =>
      el('button', { type: 'button', class: 'pick-btn', 'data-id': f.id, 'aria-label': `Frame ${i + 1}`, onclick: () => submit(f.id) },
        el('span', { class: 'pick-key' }, String(i + 1)), pixelFigure(bufs[i]!, ui, 168), el('span', { class: 'mark' }, '')));
    function submit(id: string): void { ui.submit(id); }
    host.append(el('div', { class: 'item-figure' }, preview), caption, el('div', { class: 'tools' }, playBtn),
      el('p', { class: 'note' }, 'Which frame breaks the motion? Pick it from the strip (1-9).'),
      el('div', { class: 'pick-grid frame-strip', role: 'group', 'aria-label': 'Frames' }, ...buttons));
    ui.onKey((e) => {
      if (e.key.toLowerCase() === 'p') { toggle(); return true; }
      const i = digitIndex(e);
      if (i < 0 || i >= p.frames.length) return false;
      submit(p.frames[i]!.id);
      return true;
    });
    return {
      reveal(chosen) {
        buttons.forEach((b, i) => {
          const id = p.frames[i]!.id, mark = b.querySelector('.mark')!;
          b.disabled = true;
          if (id === q.answer) { b.classList.add('right'); mark.textContent = '✓ the odd frame'; }
          else if (id === chosen) { b.classList.add('wrong'); mark.textContent = '✗ your pick'; }
        });
      },
    };
  },
};
