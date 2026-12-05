<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/ckgiri/noinspect/main/assets/logo-dark.svg">
  <img src="https://raw.githubusercontent.com/ckgiri/noinspect/main/assets/logo.svg" alt="noinspect logo" width="96" height="96">
</picture>

# noinspect

### Discourage opening DevTools on your site

Make F12, Ctrl+Shift+I and "view source" do nothing, and notice when DevTools are open to blur the page or run your code.<br>
One script tag or one import. Typing, forms and accessibility keep working.

[![npm version](https://img.shields.io/npm/v/noinspect?color=cb3837&logo=npm)](https://www.npmjs.com/package/noinspect)
![Size](https://img.shields.io/badge/gzipped-1.1%20kB-brightgreen)
![Zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

**F12** · **Ctrl+Shift+I/J/C** · **view source** · **Mac shortcuts** · **blur when open** · **one script tag** · **any framework**

[**Live demo**](https://ckgiri.github.io/noinspect/) · [Quick start](#-quick-start) · [What it does](#-what-it-does) · [Options](#%EF%B8%8F-options) · [Script tag](#-script-tag-options) · [Frameworks](#-frameworks) · [What it cannot do](#-what-it-cannot-do) · [FAQ](#-faq)

</div>

---

## 🚀 Quick start

**Plain HTML, WordPress, Shopify, Webflow, any site:** paste this into the `<head>`.

```html
<script src="https://cdn.jsdelivr.net/npm/noinspect@1"></script>
```

That's it: the DevTools and view-source shortcuts stop working on your page. Want more? Add [data attributes](#-script-tag-options):

```html
<script src="https://cdn.jsdelivr.net/npm/noinspect@1" data-blur data-contextmenu></script>
```

**With a bundler:**

```sh
npm install noinspect
```

```js
import { protect } from 'noinspect';

protect(); // F12, Ctrl+Shift+I/J/C, Ctrl+U do nothing
protect({ blur: true }); // also blur the page while DevTools are open
protect({ onOpen: () => console.clear() }); // or run your own code
```

`protect()` returns a function that turns protection off again.

## 🎯 What it does

| Shortcut                                                   | Opens           | Blocked                  |
| ---------------------------------------------------------- | --------------- | ------------------------ |
| `F12`                                                      | DevTools        | ✅                       |
| `Ctrl+Shift+I` · `Cmd+Option+I`                            | DevTools        | ✅                       |
| `Ctrl+Shift+J` · `Cmd+Option+J` · `Ctrl+Shift+K` (Firefox) | Console         | ✅                       |
| `Ctrl+Shift+C` · `Cmd+Option+C` · `Cmd+Shift+C`            | Inspect element | ✅                       |
| `Ctrl+U` · `Cmd+Option+U` · `Cmd+U` (Firefox on Mac)       | View source     | ✅                       |
| Right-click → Inspect                                      | Inspect element | with `contextmenu: true` |

Shortcuts are matched by physical key, so they work on any keyboard layout. Ordinary shortcuts (copy, paste, italic) and typing are never touched.

**Noticing open DevTools.** DevTools docked to the side or bottom of the window make the page much narrower or shorter than the window. noinspect checks for that when the window is resized and once a second, and then blurs the page, redirects, or calls your `onOpen`. When DevTools close, the blur goes away and `onClose` is called. Zooming in shrinks the page in both directions, so zoom is not mistaken for DevTools.

About 1.1 kB minified and gzipped, no dependencies, typed, safe during server-side rendering, and tested in real Chromium and WebKit on every change.

## ⚙️ Options

```js
protect({
  keys: true, // block the DevTools and view-source shortcuts
  contextmenu: false, // block the right-click menu (it has "Inspect"); form fields keep theirs
  blur: false, // blur the page while DevTools are open
  redirect: '/please-close-devtools', // go to this URL when DevTools open
  onOpen: () => {}, // called when DevTools open
  onClose: () => {}, // called when they close again
  interval: 1000, // how often to check, in milliseconds
  threshold: 160, // pixels between the window and the page that count as DevTools
  message: 'Developer tools are disabled', // shown briefly when a shortcut is blocked
  onBlock: (shortcut, event) => {}, // 'devtools' | 'console' | 'elements' | 'view-source' | 'contextmenu'
});
```

Detection only runs when `blur`, `redirect`, `onOpen` or `onClose` is set.

Two helpers are exported too:

```js
import { looksOpen, shortcutOf } from 'noinspect';

looksOpen(); // true if DevTools look open right now
shortcutOf(event); // 'devtools', 'console', 'elements', 'view-source' or undefined for a keydown event
```

## 🏷️ Script tag options

The script tag reads the same options from `data-` attributes. A flag is on when present, and off with `="false"`.

| Attribute                                     | Same as                             |
| --------------------------------------------- | ----------------------------------- |
| `data-blur` `data-contextmenu`                | `blur: true`, `contextmenu: true`   |
| `data-keys="false"`                           | `keys: false`                       |
| `data-redirect="/closed.html"`                | `redirect`                          |
| `data-message="Developer tools are disabled"` | `message`                           |
| `data-interval="500"` `data-threshold="200"`  | `interval`, `threshold`             |
| `data-manual`                                 | don't protect yet; call it yourself |

With `data-manual`, the script only defines `window.noinspect`:

```html
<script src="https://cdn.jsdelivr.net/npm/noinspect@1" data-manual></script>
<script>
  noinspect.protect({ onOpen: () => (document.title = '👀') });
</script>
```

## 🧩 Frameworks

**React**

```jsx
import { useEffect } from 'react';
import { protect } from 'noinspect';

export function App() {
  useEffect(() => protect({ blur: true }), []);
  return <Main />;
}
```

**Vue**

```js
import { onMounted, onUnmounted } from 'vue';
import { protect } from 'noinspect';

let off;
onMounted(() => (off = protect()));
onUnmounted(() => off());
```

**Svelte**

```svelte
<script>
  import { onMount } from 'svelte';
  import { protect } from 'noinspect';
  onMount(() => protect());
</script>
```

**Next.js / Nuxt / Astro:** call `protect()` in client code (an effect, `onMounted`, or a `<script>`). On the server it does nothing.

## 🙏 What it cannot do

Be honest with yourself and your clients: **this is a deterrent, not security.**

- DevTools can always be opened from the browser's menu, and some browsers don't let pages block every shortcut.
- DevTools in a separate window are not noticed, and nothing works with JavaScript turned off.
- Everything the browser downloads can be read without DevTools: view-source: URLs, saving the page, a proxy, `curl`.

noinspect stops the curious visitor who presses F12, which is most of them. Secrets (API keys, prices you haven't announced, answers to a quiz) must never be sent to the browser at all; check them on your server.

Don't use it on sites where developers are your audience: it will annoy them, and it gets in the way of people debugging problems on their own machine.

## ♿ Accessibility

- Typing, keyboard navigation, screen readers and browser zoom are never touched. Only the shortcuts in the table above are blocked.
- With `contextmenu: true`, inputs, text areas, selects and editable areas keep their right-click menu, for paste and spell-check.
- The `message` is a `role="status"` element, so screen readers announce it.

## ❓ FAQ

**Will the page blur for a visitor who isn't using DevTools?**
It shouldn't. A normal window, a narrow window, zooming in or out and most browser sidebars don't trigger it. A browser sidebar wider than 160 pixels, or tall toolbars plus an info bar, could; raise `threshold` if you see that. Inside iframes detection is turned off, because the window size there belongs to the parent page.

**Does it work on phones?**
Phones don't have DevTools shortcuts or docked DevTools, so there's nothing to block. It does no harm there.

**Does it hurt SEO?**
No. Search engines read your HTML, and noinspect changes nothing on the page unless DevTools are open.

**Can I also stop right-click, copying and image saving?**
Use [norightclick](https://www.npmjs.com/package/norightclick), the companion package. Both work together.

## 📄 License

[MIT](LICENSE)
