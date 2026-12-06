# Contributing to noinspect

Thanks for helping. Small, focused pull requests are the easiest to review.

## Good first contributions

- **A false alarm**: a browser, toolbar or window setup where the page blurs without DevTools open. Open an issue with the browser, OS and the values of `outerWidth`, `innerWidth`, `outerHeight` and `innerHeight`. These matter most: a false alarm hurts real visitors.
- **A shortcut that still gets through** in some browser. Include the browser, OS and keyboard layout.
- **A platform recipe** for the README: WordPress, Shopify, Webflow, Ghost, Squarespace.

## Project layout

- `src/index.ts` is the library: `protect()`, `looksOpen()` and `shortcutOf()`.
- `src/global.ts` is the classic `<script>` build, which reads options from `data-` attributes.
- `test/noinspect.test.js` runs in jsdom: every option and branch, with window sizes set by hand, and the classic build.
- `test/browser/run.mjs` runs in real Chromium and WebKit with Playwright: real key presses, right-click and window sizes.
- `docs/` is the live demo at https://ckgiri.github.io/noinspect/, served by GitHub Pages from the main branch. After changing `src/`, run `npm run docs` to update `docs/noinspect.global.js`; a test fails when it is out of date.
- `scripts/size.mjs` fails the build if either file grows past its size limit.

## Setup

```sh
git clone https://github.com/ckgiri/noinspect.git
cd noinspect
npm install
npx playwright-core install chromium webkit   # once, for the browser tests
npm test
npm run test:browser
```

## Checks

`npm run check` runs lint, formatting, types, tests with coverage, the size limits and the package checks. CI also runs the browser tests.

## Rules of thumb

- No runtime dependencies. Check `npm run size` after a change.
- No false alarms: when in doubt, detection should say "closed".
- Never block typing, ordinary shortcuts, zoom or screen readers. No `debugger` traps or anything that slows the page down.
- Keep the docs honest: this is a deterrent, not security.

## Releasing

Maintainers: bump the version in `package.json`, add a CHANGELOG entry, commit, then push a tag `vX.Y.Z`. The release workflow checks, publishes to npm and creates the GitHub release.
