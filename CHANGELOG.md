# Changelog

All notable changes to noinspect are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [semantic versioning](https://semver.org/).

## [1.0.0] - 2026-12-05

First public release.

### Added

- `protect(options?)`: blocks the DevTools and view-source shortcuts (F12, Ctrl+Shift+I/J/C/K, Ctrl+U, and Cmd+Option+I/J/C/U, Cmd+Shift+C and Cmd+U on a Mac), matched by physical key. Returns a function that turns it off.
- `contextmenu`: optionally blocks the right-click menu, except in form fields.
- Detection of DevTools docked to the side or bottom, on resize and on a timer: `blur`, `redirect`, `onOpen` and `onClose`. Zooming in is not mistaken for DevTools; detection is off inside iframes.
- `message` (announced to screen readers) and `onBlock`.
- `looksOpen()` and `shortcutOf(event)` helpers.
- Classic `<script>` build for any site, configured with `data-` attributes, with `data-manual` to call it yourself.
- Safe during server-side rendering. About 1.1 kB minified and gzipped, zero dependencies, typed.
- Tests in jsdom, and in real Chromium and WebKit.

[1.0.0]: https://github.com/ckgiri/noinspect/releases/tag/v1.0.0
