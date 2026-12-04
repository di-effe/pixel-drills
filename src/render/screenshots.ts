/**
 * Screenshots of editor windows (Aseprite menus and dialogs) shown in lessons: a figure with `renderer: screenshot`
 * and `params: { file: "aseprite/name.png", alt: "what it shows" }`. The files live in `content/screenshots/`,
 * are bundled with the app (no network) and are drawn as ordinary images, not as pixel buffers.
 */
export const SCREENSHOT = 'screenshot';

const files = import.meta.glob<string>('/content/screenshots/**/*.png', { eager: true, query: '?url', import: 'default' });

/** URL of a bundled screenshot by its path under `content/screenshots/`, or undefined when there is no such file. */
export const screenshotUrl = (file: string): string | undefined => files[`/content/screenshots/${file}`];
