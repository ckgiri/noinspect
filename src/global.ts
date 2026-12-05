/**
 * Classic <script> build: `<script src="https://cdn.jsdelivr.net/npm/noinspect"></script>` protects the page.
 * Options come from data attributes: data-blur, data-redirect="/", data-contextmenu, data-message="...".
 * Add data-manual to only define `window.noinspect` and call `noinspect.protect()` yourself.
 */
import { looksOpen, protect, shortcutOf, type Options } from './index.js';

/** Reads options from a script tag's data attributes. A present flag is true unless its value is "false". */
export function optionsFromDataset(data: DOMStringMap): Options {
  const options: Options = {};
  for (const flag of ['keys', 'contextmenu', 'blur'] as const) {
    const value = data[flag];
    if (value !== undefined) options[flag] = value !== 'false';
  }
  if (data.redirect) options.redirect = data.redirect;
  if (data.message) options.message = data.message;
  if (data.interval) options.interval = Number(data.interval);
  if (data.threshold) options.threshold = Number(data.threshold);
  return options;
}

const script = typeof document === 'undefined' ? null : (document.currentScript as HTMLScriptElement | null);
const api = { protect, looksOpen, shortcutOf, optionsFromDataset };
(window as unknown as { noinspect: typeof api }).noinspect = api;

if (script && script.dataset.manual === undefined) protect(optionsFromDataset(script.dataset));
