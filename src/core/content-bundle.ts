/**
 * Course content as the browser sees it: Vite globs the YAML under content/packs and the yaml plugin
 * (vite.config.ts) turns each file into JSON at build time. `npm run content:check` has already
 * validated everything, so no schema code ships in the app.
 */
import type { Item, ModuleDef } from './schemas';

const itemFiles = import.meta.glob<Item[]>('/content/packs/**/items/*.yaml', { eager: true, import: 'default' });
const moduleFiles = import.meta.glob<ModuleDef>('/content/packs/**/module.yaml', { eager: true, import: 'default' });

const lessonFiles = import.meta.glob<string>('/content/packs/**/lessons/*.md', { eager: true, query: '?raw', import: 'default' });

export interface BundledModule {
  def: ModuleDef;
  items: { file: string; item: Item }[];
}

export function bundledModules(): BundledModule[] {
  return Object.entries(moduleFiles)
    .map(([path, def]) => {
      const dir = path.slice(0, path.lastIndexOf('/'));
      const items = Object.entries(itemFiles)
        .filter(([f]) => f.startsWith(`${dir}/items/`))
        .flatMap(([file, list]) => list.map((item) => ({ file: file.slice(1), item })));
      return { def, items };
    })
    .sort((a, b) => a.def.order - b.def.order);
}

export interface BundledLesson {
  moduleId: string;
  /** Path inside the module, as `lessonRef` and `module.yaml` write it: `lessons/01-one-light.md`. */
  path: string;
  raw: string;
}

/** Every lesson file, keyed to its module by folder. A lessonRef is `<moduleId>/<path>[#anchor]`. */
export function bundledLessons(): BundledLesson[] {
  const dirs = Object.entries(moduleFiles).map(([p, def]) => ({ dir: p.slice(0, p.lastIndexOf('/')), id: def.id }));
  return Object.entries(lessonFiles).flatMap(([file, raw]) => {
    const m = dirs.find((d) => file.startsWith(`${d.dir}/lessons/`));
    return m ? [{ moduleId: m.id, path: file.slice(m.dir.length + 1), raw }] : [];
  });
}
