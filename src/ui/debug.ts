/** "Debug: show seed and params" for bug reports: the Settings checkbox, or `?debug` in the URL. */
let setting = false;
export const debug = {
  set(v: boolean): void { setting = v; },
  get on(): boolean { return setting || new URLSearchParams(location.search).has('debug'); },
};
