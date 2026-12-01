export type Difficulty = 1 | 2 | 3 | 4 | 5;

export interface Explain {
  correct: string;
  perOption?: Record<string, string>;
  lessonRef?: string;
}

export interface Provenance {
  generatorId?: string;
  seed?: number;
  params?: object;
  itemFile?: string;
}

/** The common contract: every question, authored or generated, becomes one of these. */
export interface QuestionInstance {
  id: string; // `${source}:${itemId|generatorId}:${seed}`
  skill: string[];
  type: string; // questionTypes registry id
  difficulty: Difficulty;
  prompt: string; // Markdown
  payload: unknown;
  answer: unknown;
  hint?: string; // shown on request; using it lowers the score
  explain: Explain;
  provenance: Provenance;
}
