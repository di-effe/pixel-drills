import type { PixelImage } from '../core/registry';
import type { RGB } from './colour';

/** A logical pixel buffer (RGBA, 1 byte per channel). Never smoothed; scaled only by integers. */
export class PixelBuffer implements PixelImage {
  readonly data: Uint8ClampedArray;
  constructor(readonly width: number, readonly height: number) {
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
      throw new Error(`bad buffer size ${width}x${height}`);
    }
    this.data = new Uint8ClampedArray(width * height * 4);
  }
  inBounds(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }
  set(x: number, y: number, c: RGB, a = 255): void {
    if (!this.inBounds(x, y)) return; // drawing off-canvas is a no-op, like an editor
    const i = (y * this.width + x) * 4;
    this.data[i] = c[0]; this.data[i + 1] = c[1]; this.data[i + 2] = c[2]; this.data[i + 3] = a;
  }
  get(x: number, y: number): { rgb: RGB; a: number } {
    if (!this.inBounds(x, y)) return { rgb: [0, 0, 0], a: 0 };
    const i = (y * this.width + x) * 4;
    return { rgb: [this.data[i]!, this.data[i + 1]!, this.data[i + 2]!], a: this.data[i + 3]! };
  }
  fill(c: RGB, a = 255): void {
    for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) this.set(x, y, c, a);
  }
  /** Nearest-neighbour integer upscale into a new buffer. */
  scaled(k: number): PixelBuffer {
    if (!Number.isInteger(k) || k < 1) throw new Error('scale must be a positive integer');
    const out = new PixelBuffer(this.width * k, this.height * k);
    for (let y = 0; y < out.height; y++) {
      for (let x = 0; x < out.width; x++) {
        const s = ((Math.floor(y / k)) * this.width + Math.floor(x / k)) * 4;
        const o = (y * out.width + x) * 4;
        out.data.set(this.data.subarray(s, s + 4), o);
      }
    }
    return out;
  }
}

/** Draw a buffer onto a canvas at an integer scale with smoothing off. Browser only. */
export function drawToCanvas(canvas: HTMLCanvasElement, buf: PixelBuffer, scale: number): void {
  canvas.width = buf.width * scale;
  canvas.height = buf.height * scale;
  canvas.style.imageRendering = 'pixelated';
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const tmp = document.createElement('canvas');
  tmp.width = buf.width; tmp.height = buf.height;
  tmp.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(buf.data), buf.width, buf.height), 0, 0);
  ctx.drawImage(tmp, 0, 0, canvas.width, canvas.height);
}
