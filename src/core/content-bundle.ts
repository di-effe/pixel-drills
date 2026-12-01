/**
 * Course content as the browser sees it: Vite globs the YAML under content/packs and the yaml plugin
 * (vite.config.ts) turns each file into JSON at build time. `npm run content:check` has already
 * validated everything, so no schema code ships in the app.
 */
import type { Item, ModuleDef } from './schemas';

const itemFiles = import.meta.glob<Item[]>('/content/packs/**/items/*.yaml', { eager: true, import: 'default' });
const moduleFiles = import.meta.glob<ModuleDef>('/content/packs/**/module.yaml', { eager: true, import: 'default' });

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
