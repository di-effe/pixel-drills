import { describe, expect, it } from 'vitest';
import { fitPx } from '../src/ui/figure';
import { zoom } from '../src/ui/zoom-state';

describe('zoom levels', () => {
  it('steps 1x -> large -> larger -> largest and wraps, both ways; set(bool) keeps the old meaning', () => {
    zoom.set(true);
    expect(zoom.level).toBe('large');
    zoom.step(); expect(zoom.level).toBe('larger'); expect(zoom.factor).toBe(1.75);
    zoom.step(); expect(zoom.level).toBe('largest'); expect(zoom.large).toBe(true);
    zoom.step(); expect(zoom.level).toBe('1x'); expect(zoom.large).toBe(false);
    zoom.step(-1); expect(zoom.level).toBe('largest');
    zoom.set(false); expect(zoom.level).toBe('1x');
    zoom.set(true); expect(zoom.level).toBe('large'); expect(zoom.factor).toBe(1);
  });
  it('fitPx grows a picture by the factor but never past the window (and never below the usual size)', () => {
    expect(fitPx(144, 1, 400)).toBe(144);
    expect(fitPx(144, 2.5, 2000)).toBe(360);
    expect(fitPx(144, 2.5, 375)).toBe(255);
    expect(fitPx(320, 1.75, 360)).toBe(320); // a narrow phone keeps the usual size
  });
});
