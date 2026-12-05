/**
 * noinspect: discourage visitors from opening the browser's developer tools on your page.
 *
 * ```js
 * import { protect } from 'noinspect';
 *
 * protect();                                            // F12, Ctrl+Shift+I/J/C, view source shortcuts do nothing
 * protect({ blur: true });                              // also blur the page while DevTools look open
 * protect({ onOpen: () => alert('Please close DevTools') });
 * ```
 *
 * This deters casual visitors only. DevTools can always be opened from the browser menu, and anything the browser
 * shows can be read some other way. Detection is a heuristic: it notices DevTools docked to the side or bottom.
 */

/** A blocked shortcut, passed to `onBlock`. */
export type Shortcut = 'devtools' | 'console' | 'elements' | 'view-source' | 'contextmenu';

export interface Options {
  /** Block the DevTools and view-source keyboard shortcuts. Default `true`. */
  keys?: boolean;
  /** Block the right-click menu (it has "Inspect"). Default `false`; use norightclick for finer control. */
  contextmenu?: boolean;
  /** Blur the page while DevTools look open. Default `false`. */
  blur?: boolean;
  /** Go to this URL when DevTools look open. */
  redirect?: string;
  /** Called when DevTools look open. */
  onOpen?: () => void;
  /** Called when DevTools look closed again. */
  onClose?: () => void;
  /** How often to check, in milliseconds. Default `1000`. Size changes are also checked as they happen. */
  interval?: number;
  /** Pixels between the window and the page that count as DevTools. Default `160`. */
  threshold?: number;
  /** A short message shown when a shortcut is blocked, e.g. "Developer tools are disabled". */
  message?: string;
  /** Called when a shortcut is blocked. */
  onBlock?: (shortcut: Shortcut, event: Event) => void;
}

/** Shortcuts by physical key (`event.code`), so they work on any keyboard layout and with Option on a Mac. */
const LETTERS: Record<string, Shortcut> = { KeyI: 'devtools', KeyJ: 'console', KeyC: 'elements', KeyK: 'console' };

/** Which DevTools or view-source shortcut a key press is, if any. */
export function shortcutOf(event: KeyboardEvent): Shortcut | undefined {
  if (event.key === 'F12') return 'devtools';
  const mac = event.metaKey && event.altKey; // Cmd+Option+I/J/C/U
  const other = event.ctrlKey && event.shiftKey; // Ctrl+Shift+I/J/C/K
  if ((mac || other) && LETTERS[event.code]) return LETTERS[event.code];
  if (event.metaKey && event.shiftKey && event.code === 'KeyC') return 'elements'; // Cmd+Shift+C in Chrome on a Mac
  // Ctrl+U, Cmd+U (Firefox on Mac), Cmd+Option+U (Safari and Chrome on Mac)
  if (event.code === 'KeyU' && (event.ctrlKey || event.metaKey) && !event.shiftKey) return 'view-source';
  return undefined;
}

/**
 * Whether DevTools look open: docked DevTools make the page much narrower or much shorter than the window. Zooming in
 * shrinks the page in both directions, so a big gap on both sides counts as zoom, not DevTools. Undocked DevTools are
 * not noticed. Always false inside iframes and where the browser reports no window size (some mobile browsers).
 */
export function looksOpen(threshold = 160): boolean {
  if (typeof window === 'undefined' || window.top !== window.self || !window.outerWidth) return false;
  const side = window.outerWidth - window.innerWidth > threshold;
  const bottom = window.outerHeight - window.innerHeight > threshold;
  return side !== bottom;
}

let toast: HTMLElement | undefined;
let toastTimer: ReturnType<typeof setTimeout> | undefined;

function showMessage(text: string): void {
  const doc = window.document;
  if (!toast) {
    toast = doc.createElement('div');
    toast.setAttribute('role', 'status');
    toast.style.cssText =
      'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483647;max-width:90vw;' +
      'padding:10px 16px;border-radius:8px;background:#111;color:#fff;font:14px/1.4 system-ui,sans-serif;' +
      'box-shadow:0 4px 16px rgba(0,0,0,.25);pointer-events:none';
  }
  toast.textContent = text;
  if (!toast.isConnected) doc.body.appendChild(toast);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast?.remove(), 2000);
}

/** Turns on protection. Returns a function that turns it off again. */
export function protect(options: Options = {}): () => void {
  if (typeof window === 'undefined' || !window.document) return () => undefined;
  const doc = window.document;
  const {
    keys = true,
    contextmenu = false,
    blur = false,
    redirect,
    onOpen,
    onClose,
    interval = 1000,
    threshold = 160,
    message,
    onBlock,
  } = options;

  const block = (shortcut: Shortcut, event: Event) => {
    event.preventDefault();
    if (message) showMessage(message);
    onBlock?.(shortcut, event);
  };
  const onKey = (event: Event) => {
    const shortcut = shortcutOf(event as KeyboardEvent);
    if (shortcut) block(shortcut, event);
  };
  const onMenu = (event: Event) => {
    const el = event.target instanceof window.Element ? event.target : null;
    // Form fields keep their menu, for paste and spell-check.
    if (!el?.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])')) {
      block('contextmenu', event);
    }
  };
  if (keys) window.addEventListener('keydown', onKey, true);
  if (contextmenu) window.addEventListener('contextmenu', onMenu, true);

  // Detection only runs when something should happen.
  const detect = blur || redirect || onOpen || onClose;
  let open = false;
  let style: HTMLStyleElement | undefined;
  const check = () => {
    const now = looksOpen(threshold);
    if (now === open) return;
    open = now;
    if (open) {
      if (blur) {
        style = doc.createElement('style');
        style.textContent = 'body{filter:blur(16px)!important;pointer-events:none!important}';
        doc.head.appendChild(style);
      }
      onOpen?.();
      if (redirect) window.location.href = redirect;
    } else {
      style?.remove();
      onClose?.();
    }
  };
  let timer: ReturnType<typeof setInterval> | undefined;
  if (detect) {
    window.addEventListener('resize', check);
    timer = setInterval(check, interval);
    check();
  }

  let active = true;
  return () => {
    if (!active) return;
    active = false;
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('contextmenu', onMenu, true);
    window.removeEventListener('resize', check);
    clearInterval(timer);
    style?.remove();
  };
}

export default protect;
