import { renderers } from '../core/registry';
import { PixelBuffer } from './buffer';

/**
 * A serialisable pointer to a procedural image: a `renderers` registry id plus its params.
 * Generic question types (pick-correct, spot-error, dir-ring…) draw whatever a generator
 * hands them through this, so no generator-specific code lives in the UI.
 */
export interface ImageRef {
  renderer: string;
  params: unknown;
}

export function renderImage(ref: ImageRef): PixelBuffer {
  const img = (renderers.get(ref.renderer) as (p: unknown) => PixelBuffer)(ref.params);
  return img instanceof PixelBuffer ? img : (() => { throw new Error(`renderer "${ref.renderer}" must return a PixelBuffer`); })();
}
