import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { JSDOM } from 'jsdom';
import protectDefault, { looksOpen, protect, shortcutOf } from '../dist/index.js';

const GLOBAL = readFileSync(new URL('../dist/noinspect.global.js', import.meta.url), 'utf8');
const BODY = '<p id="text">Hello</p><input id="field">';

let window;
let document;
const undos = [];

function page() {
  const dom = new JSDOM(`<!doctype html><html><head></head><body>${BODY}</body></html>`, {
    url: 'https://example.com/',
    pretendToBeVisual: true,
  });
  window = dom.window;
  document = window.document;
  globalThis.window = window;
  size(1200, 800, 1200, 800);
}

/** Sets the window and page sizes. Docked DevTools make the page (inner) smaller than the window (outer). */
function size(outerWidth, outerHeight, innerWidth, innerHeight, win = window) {
  for (const [key, value] of Object.entries({ outerWidth, outerHeight, innerWidth, innerHeight })) {
    Object.defineProperty(win, key, { value, configurable: true });
  }
}

const on = (options) => {
  const undo = protect(options);
  undos.push(undo);
  return undo;
};

/** Presses a key and says whether the browser's default action was blocked. */
function press(init, target = document.body) {
  const event = new window.KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event.defaultPrevented;
}
function rightClick(el) {
  const event = new window.Event('contextmenu', { bubbles: true, cancelable: true });
  el.dispatchEvent(event);
  return event.defaultPrevented;
}

beforeEach(() => page());
afterEach(() => {
  while (undos.length) undos.pop()();
});

describe('shortcuts', () => {
  it('blocks F12 and the DevTools shortcuts on Windows, Linux and Mac', () => {
    on();
    assert.equal(press({ key: 'F12' }), true);
    for (const code of ['KeyI', 'KeyJ', 'KeyC', 'KeyK']) {
      assert.equal(press({ code, ctrlKey: true, shiftKey: true }), true, `Ctrl+Shift+${code}`);
      assert.equal(press({ code, metaKey: true, altKey: true }), true, `Cmd+Option+${code}`);
    }
    assert.equal(press({ code: 'KeyC', metaKey: true, shiftKey: true }), true, 'Cmd+Shift+C');
  });

  it('blocks view source: Ctrl+U, Cmd+U and Cmd+Option+U', () => {
    on();
    assert.equal(press({ code: 'KeyU', ctrlKey: true }), true);
    assert.equal(press({ code: 'KeyU', metaKey: true }), true);
    assert.equal(press({ code: 'KeyU', metaKey: true, altKey: true }), true);
  });

  it('leaves ordinary shortcuts alone', () => {
    on();
    assert.equal(press({ code: 'KeyC', ctrlKey: true }), false, 'copy');
    assert.equal(press({ code: 'KeyI', ctrlKey: true }), false, 'italic');
    assert.equal(press({ code: 'KeyU', ctrlKey: true, shiftKey: true }), false);
    assert.equal(press({ code: 'KeyI', shiftKey: true }), false, 'typing a capital I');
    assert.equal(press({ key: 'F5' }), false);
  });

  it('names the shortcut, and keys: false turns blocking off', () => {
    const seen = [];
    on({ onBlock: (shortcut) => seen.push(shortcut), message: 'Developer tools are disabled' });
    press({ key: 'F12' });
    press({ code: 'KeyJ', ctrlKey: true, shiftKey: true });
    press({ code: 'KeyU', ctrlKey: true });
    assert.deepEqual(seen, ['devtools', 'console', 'view-source']);
    assert.equal(document.querySelector('[role="status"]').textContent, 'Developer tools are disabled');
    assert.equal(document.querySelectorAll('[role="status"]').length, 1, 'one message element, reused');
    undos.pop()();
    on({ keys: false });
    assert.equal(press({ key: 'F12' }), false);
  });

  it('blocks before the page’s own key handlers run, and still lets them see the key', () => {
    on();
    let seen;
    document.body.addEventListener('keydown', (event) => (seen = event.defaultPrevented));
    press({ key: 'F12' });
    assert.equal(seen, true);
  });

  it('shortcutOf names a key press, or returns undefined', () => {
    assert.equal(shortcutOf({ key: 'F12' }), 'devtools');
    assert.equal(shortcutOf({ key: 'a', code: 'KeyA', ctrlKey: true, shiftKey: true }), undefined);
  });

  it('is the default export too', () => {
    undos.push(protectDefault());
    assert.equal(press({ key: 'F12' }), true);
  });
});

describe('right-click', () => {
  it('is left alone by default', () => {
    on();
    assert.equal(rightClick(document.getElementById('text')), false);
  });

  it('contextmenu: true blocks it, except in form fields', () => {
    const seen = [];
    on({ contextmenu: true, onBlock: (shortcut) => seen.push(shortcut) });
    assert.equal(rightClick(document.getElementById('text')), true);
    assert.equal(rightClick(document.getElementById('field')), false);
    assert.equal(rightClick(document), true, 'a target that is not an element');
    assert.deepEqual(seen, ['contextmenu', 'contextmenu']);
  });
});

describe('detecting DevTools', () => {
  it('looksOpen: true when the page is much smaller than the window, at the side or the bottom', () => {
    assert.equal(looksOpen(), false);
    size(1200, 800, 800, 800);
    assert.equal(looksOpen(), true, 'docked to the side');
    size(1200, 800, 1200, 500);
    assert.equal(looksOpen(), true, 'docked to the bottom');
    size(1200, 800, 1100, 700);
    assert.equal(looksOpen(), false, 'browser toolbars and a sidebar are not DevTools');
    size(1200, 800, 1100, 780);
    assert.equal(looksOpen(50), true, 'a custom threshold');
    size(1200, 800, 600, 360);
    assert.equal(looksOpen(), false, 'zoomed in to 200%: the page shrinks both ways');
  });

  it('looksOpen: false without window sizes, in iframes and without a browser', () => {
    size(0, 0, 800, 600);
    assert.equal(looksOpen(), false, 'no window size');
    size(1200, 800, 300, 300);
    const frame = { top: {}, outerWidth: 1200, outerHeight: 800, innerWidth: 300, innerHeight: 300 };
    frame.self = frame;
    globalThis.window = frame;
    assert.equal(looksOpen(), false, 'in an iframe the window size is the parent page’s');
    delete globalThis.window;
    assert.equal(looksOpen(), false);
  });

  it('calls onOpen and onClose as DevTools open and close (on resize)', () => {
    const seen = [];
    on({ onOpen: () => seen.push('open'), onClose: () => seen.push('close') });
    size(1200, 800, 700, 800);
    window.dispatchEvent(new window.Event('resize'));
    window.dispatchEvent(new window.Event('resize'));
    size(1200, 800, 1200, 800);
    window.dispatchEvent(new window.Event('resize'));
    assert.deepEqual(seen, ['open', 'close']);
  });

  it('notices DevTools that were already open, and checks on a timer', async () => {
    size(1200, 800, 700, 800);
    const seen = [];
    on({ onOpen: () => seen.push('open'), onClose: () => seen.push('close'), interval: 10 });
    assert.deepEqual(seen, ['open']);
    size(1200, 800, 1200, 800);
    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.deepEqual(seen, ['open', 'close']);
  });

  it('blur: blurs the page while DevTools look open', () => {
    on({ blur: true });
    assert.equal(document.head.querySelector('style'), null);
    size(1200, 800, 700, 800);
    window.dispatchEvent(new window.Event('resize'));
    assert.match(document.head.querySelector('style').textContent, /body\{filter:blur\(16px\)/);
    size(1200, 800, 1200, 800);
    window.dispatchEvent(new window.Event('resize'));
    assert.equal(document.head.querySelector('style'), null);
  });

  it('redirect: goes to another page', () => {
    // jsdom cannot navigate, so this runs against a stand-in window.
    let target;
    const fake = {
      document,
      outerWidth: 1200,
      outerHeight: 800,
      innerWidth: 700,
      innerHeight: 800,
      addEventListener() {},
      removeEventListener() {},
      location: {
        set href(value) {
          target = value;
        },
      },
    };
    fake.top = fake.self = fake;
    globalThis.window = fake;
    on({ redirect: '/closed.html', keys: false });
    assert.equal(target, '/closed.html');
  });

  it('does not run without something to do', () => {
    size(1200, 800, 700, 800);
    on();
    assert.equal(document.head.querySelector('style'), null);
  });
});

describe('turning it off', () => {
  it('removes listeners, the timer and the blur; calling it twice is safe', () => {
    const seen = [];
    size(1200, 800, 700, 800);
    const undo = protect({ contextmenu: true, blur: true, onClose: () => seen.push('close') });
    undo();
    undo();
    assert.equal(press({ key: 'F12' }), false);
    assert.equal(rightClick(document.getElementById('text')), false);
    assert.equal(document.head.querySelector('style'), null);
    size(1200, 800, 1200, 800);
    window.dispatchEvent(new window.Event('resize'));
    assert.deepEqual(seen, []);
  });

  it('does nothing without a browser', () => {
    delete globalThis.window;
    protect()();
  });
});

describe('classic <script> build', () => {
  function load(attributes = '') {
    const dom = new JSDOM(
      `<!doctype html><html><head><script ${attributes}>${GLOBAL}</script></head><body>${BODY}</body></html>`,
      { runScripts: 'dangerously', url: 'https://example.com/' },
    );
    return dom.window;
  }
  const pressIn = (win, init) => {
    const event = new win.KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
    win.document.body.dispatchEvent(event);
    return event.defaultPrevented;
  };

  it('protects the page as soon as it is included', () => {
    const win = load();
    assert.equal(typeof win.noinspect.protect, 'function');
    assert.equal(typeof win.noinspect.looksOpen, 'function');
    assert.equal(pressIn(win, { key: 'F12' }), true);
  });

  it('reads options from data attributes', () => {
    const win = load('data-keys="false" data-contextmenu');
    assert.equal(pressIn(win, { key: 'F12' }), false);
    const event = new win.Event('contextmenu', { bubbles: true, cancelable: true });
    win.document.getElementById('text').dispatchEvent(event);
    assert.equal(event.defaultPrevented, true);
    const options = win.noinspect.optionsFromDataset({
      blur: '',
      redirect: '/',
      message: 'No',
      interval: '500',
      threshold: '200',
    });
    assert.deepEqual(JSON.parse(JSON.stringify(options)), {
      blur: true,
      redirect: '/',
      message: 'No',
      interval: 500,
      threshold: 200,
    });
  });

  it('data-manual only defines window.noinspect', () => {
    const win = load('data-manual');
    assert.equal(pressIn(win, { key: 'F12' }), false);
    win.noinspect.protect();
    assert.equal(pressIn(win, { key: 'F12' }), true);
  });
});

describe('live demo', () => {
  it('docs/ has the current classic build (run `npm run docs` after changing src/)', () => {
    const docs = readFileSync(new URL('../docs/noinspect.global.js', import.meta.url), 'utf8');
    assert.equal(docs, GLOBAL);
  });
});
