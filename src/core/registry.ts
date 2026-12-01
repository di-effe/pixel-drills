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

/** UI for a question type is added in milestone 2; the registry exists now so ids can be validated. */
export interface QuestionTypeDef {
  id: string;
}

export const generators = new Registry<Generator>('generators');
export const graders = new Registry<Grader>('graders');
export const questionTypes = new Registry<QuestionTypeDef>('questionTypes');
export const renderers = new Registry<unknown>('renderers');
