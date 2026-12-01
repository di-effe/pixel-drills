/**
 * Content loading, shared by the Node tools and the tests.
 * (The browser bundle will load pre-built JSON in a later milestone; no engine code
 * ever hard-codes content.)
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from 'yaml';
import type { ZodType } from 'zod';
import {
  ExerciseSchema, ItemFileSchema, LessonFrontMatterSchema, ModuleSchema, PaletteSchema,
  type Exercise, type Item, type ModuleDef, type Palette,
} from './schemas';

export interface Problem { file: string; message: string }
export interface LoadedModule {
  dir: string;
  def: ModuleDef;
  items: { file: string; item: Item }[];
  exercises: { file: string; exercise: Exercise }[];
  lessons: string[];
}
export interface LoadedContent {
  modules: LoadedModule[];
  palettes: { file: string; palette: Palette }[];
  problems: Problem[];
}

function walk(dir: string, ext: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const p = join(dir, name);
      return statSync(p).isDirectory() ? walk(p, ext) : p.endsWith(ext) ? [p] : [];
    });
}

function readYaml<T>(file: string, schema: ZodType<T>, root: string, problems: Problem[]): T | undefined {
  const rel = relative(root, file);
  let raw: unknown;
  try {
    raw = parse(readFileSync(file, 'utf8'));
  } catch (e) {
    problems.push({ file: rel, message: `YAML parse error: ${(e as Error).message}` });
    return undefined;
  }
  const r = schema.safeParse(raw);
  if (!r.success) {
    for (const issue of r.error.issues) {
      problems.push({ file: rel, message: `${issue.path.join('.') || '(root)'}: ${issue.message}` });
    }
    return undefined;
  }
  return r.data;
}

export function splitFrontMatter(text: string): { data: unknown; body: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  return m ? { data: parse(m[1] ?? ''), body: m[2] ?? '' } : { data: undefined, body: text };
}

/** Load and validate everything under `<root>/content`. Never throws on bad content; collects problems. */
export function loadContent(root: string): LoadedContent {
  const problems: Problem[] = [];
  const out: LoadedContent = { modules: [], palettes: [], problems };

  for (const file of walk(join(root, 'content/palettes'), '.yaml')) {
    const palette = readYaml(file, PaletteSchema, root, problems);
    if (palette) out.palettes.push({ file: relative(root, file), palette });
  }

  for (const moduleFile of walk(join(root, 'content/packs'), 'module.yaml')) {
    const dir = join(moduleFile, '..');
    const def = readYaml(moduleFile, ModuleSchema, root, problems);
    if (!def) continue;
    const mod: LoadedModule = { dir, def, items: [], exercises: [], lessons: [] };

    for (const f of walk(join(dir, 'items'), '.yaml')) {
      for (const item of readYaml(f, ItemFileSchema, root, problems) ?? []) {
        mod.items.push({ file: relative(root, f), item });
      }
    }
    for (const f of walk(join(dir, 'exercises'), '.yaml')) {
      const exercise = readYaml(f, ExerciseSchema, root, problems);
      if (exercise) mod.exercises.push({ file: relative(root, f), exercise });
    }
    for (const f of walk(join(dir, 'lessons'), '.md')) {
      const rel = relative(root, f);
      const r = LessonFrontMatterSchema.safeParse(splitFrontMatter(readFileSync(f, 'utf8')).data);
      if (!r.success) problems.push({ file: rel, message: `front matter: ${r.error.issues.map((i) => i.message).join('; ')}` });
      mod.lessons.push(rel);
    }

    // Cross-checks: declared skills and lesson files must exist.
    const skillIds = new Set(def.skills.map((s) => s.id));
    const rel = relative(root, moduleFile);
    for (const l of def.lessons) {
      if (!existsSync(join(dir, l))) problems.push({ file: rel, message: `lesson not found: ${l}` });
    }
    for (const { file, item } of mod.items) {
      for (const s of item.skills) {
        if (!skillIds.has(s)) problems.push({ file, message: `item "${item.id}" uses undeclared skill "${s}"` });
      }
    }
    out.modules.push(mod);
  }

  const seen = new Map<string, string>();
  for (const m of out.modules) {
    for (const { file, item } of m.items) {
      const prev = seen.get(item.id);
      if (prev) problems.push({ file, message: `duplicate item id "${item.id}" (also in ${prev})` });
      seen.set(item.id, file);
    }
  }
  return out;
}
