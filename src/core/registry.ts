import type { Rng } from './rng';
import type { QuestionInstance } from './types';

/** A tiny typed id → thing map. Content refers to ids only. */
export class Registry<T> {
  private items = new Map<string, T>();
  constructor(readonly name: string) {}

  register(id: string, item: T): void {
    if (this.items.has(id)) throw new Error(`${this.name}: duplicate id "${id}"`);
    this.items.set(id, item);
  }
  get(id: string): T {
    const item = this.items.get(id);
    if (!item) throw new Error(`${this.name}: unknown id "${id}"`);
    return item;
  }
  has(id: string): boolean {
    return this.items.has(id);
  }
  ids(): string[] {
    return [...this.items.keys()].sort();
  }
}

export interface GeneratorContext {
  /** Palettes etc. will be added here as the engine grows. */
  readonly source: string;
}
export type Generator = (rng: Rng, params: Record<string, unknown>, ctx: GeneratorContext) => QuestionInstance;

export interface GradeResult {
  pass: boolean;
  score?: number;
  messages: string[];
  /** Problem pixels for the annotated overlay. */
  marks?: { x: number; y: number; kind: 'orphan' | 'jaggy' | 'double' | 'other' }[];
}
export interface PixelImage {
  width: number;
  height: number;
  data: Uint8ClampedArray; // RGBA
}
export type Grader = (image: PixelImage, spec: Record<string, unknown>) => GradeResult;

/** Services the session runner gives a question UI. */
export interface QuestionUi {
  /** True when images should be drawn large; false means native 1x (game scale). */
  zoomLarge(): boolean;
  /** How much bigger than usual to draw large images (1, 1.75 or 2.5); absent means 1. Pictures never exceed the window width. */
  zoomFactor?(): number;
  /** True while the grey view is on (see `QuestionInstance.greyAid`): pictures are drawn through `greyBuffer`. */
  grey?(): boolean;
  /** Called when the zoom changes. Callbacks are dropped when the question ends. */
  onZoom(cb: () => void): void;
  /** Called for number keys (and other keys the runner doesn't own). Return true if handled. */
  onKey(cb: (e: KeyboardEvent) => boolean): void;
  /** The learner's answer. Only the first call counts. */
  submit(chosen: unknown): void;
}
export interface QuestionView {
  /** Show which option was chosen and which was right (never colour-only). Inputs are locked by the runner. */
  reveal(chosen: unknown, correct: boolean): void;
}
/** One interaction style: pure answer checking plus the DOM for it. */
export interface QuestionTypeDef {
  id: string;
  check(q: QuestionInstance, chosen: unknown): boolean;
  /**
   * Keys into `explain.perOption` that describe what the learner picked, so the feedback can say why each
   * wrong pick is wrong. Default: the chosen id(s). click-pixel maps clicked pixels to tone names instead.
   */
  choiceKeys?(q: QuestionInstance, chosen: unknown): string[];
  mount(host: HTMLElement, q: QuestionInstance, ui: QuestionUi): QuestionView;
}

export const generators = new Registry<Generator>('generators');
export const graders = new Registry<Grader>('graders');
export const questionTypes = new Registry<QuestionTypeDef>('questionTypes');
/** Procedural image makers; question payloads refer to them by id via `ImageRef` (see render/image-ref.ts). */
export const renderers = new Registry<(params: never) => PixelImage>('renderers');
