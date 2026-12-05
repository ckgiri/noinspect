// Real-browser checks that jsdom cannot do: real key presses (with real `key` and `code` values), real right-click,
// and real window sizes, so a normal window is never mistaken for open DevTools.
// Uses the classic <script> build, as a site would. Run with `npm run test:browser`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium, webkit } from 'playwright-core';

const GLOBAL = readFileSync(new URL('../../dist/noinspect.global.js', import.meta.url), 'utf8');

const html = (attributes) => `<!doctype html>
<html><head><script ${attributes}>${GLOBAL}</script></head>
<body><p id="text">Hello</p><input id="field"></body></html>`;

let failures = 0;
async function test(name, fn) {
  try {
    await fn();
    console.log(`  ✔ ${name}`);
  } catch (error) {
    failures++;
    console.log(`  ✖ ${name}\n    ${error.message.split('\n').join('\n    ')}`);
  }
}

async function open(browserType, attributes = '') {
  const browser = await browserType.launch();
  const page = await browser.newPage();
  await page.setContent(html(attributes));
  // Records, for every non-modifier key, whether noinspect blocked it.
  await page.evaluate(() => {
    window.blocked = [];
    document.addEventListener('keydown', (e) => {
      if (!/^(Control|Shift|Alt|Meta)$/.test(e.key)) window.blocked.push(e.defaultPrevented);
    });
  });
  await page.click('#text');
  return { browser, page };
}

/** Presses each key combination and returns whether each was blocked. */
async function pressAll(page, combos) {
  await page.evaluate(() => (window.blocked = []));
  for (const combo of combos) await page.keyboard.press(combo);
  return page.evaluate(() => window.blocked);
}

const DEVTOOLS = [
  'F12',
  'Control+Shift+KeyI',
  'Control+Shift+KeyJ',
  'Control+Shift+KeyC',
  'Control+Shift+KeyK',
  'Control+KeyU',
  'Meta+Alt+KeyI',
  'Meta+Alt+KeyJ',
  'Meta+Alt+KeyC',
  'Meta+Alt+KeyU',
  'Meta+Shift+KeyC',
];

for (const [name, browserType] of [
  ['chromium', chromium],
  ['webkit', webkit],
]) {
  console.log(name);
  {
    const { browser, page } = await open(browserType);
    await test('F12, Ctrl+Shift+I/J/C/K, Ctrl+U and the Mac shortcuts are blocked', async () => {
      assert.deepEqual(
        await pressAll(page, DEVTOOLS),
        DEVTOOLS.map(() => true),
      );
    });
    await test('typing and ordinary shortcuts are not', async () => {
      const combos = ['KeyI', 'Shift+KeyI', 'Control+KeyC', 'Control+KeyI', 'F5', 'Control+Shift+KeyU'];
      assert.deepEqual(
        await pressAll(page, combos),
        combos.map(() => false),
      );
      await page.click('#field');
      await page.keyboard.type('Inspect');
      assert.equal(await page.inputValue('#field'), 'Inspect');
    });
    await test('right-click is left alone by default', async () => {
      const blocked = page.evaluate(
        () => new Promise((resolve) => window.addEventListener('contextmenu', (e) => resolve(e.defaultPrevented))),
      );
      await page.click('#text', { button: 'right' });
      assert.equal(await blocked, false);
    });
    await test('a normal window does not look like open DevTools', async () => {
      assert.equal(await page.evaluate(() => noinspect.looksOpen()), false);
      for (const [width, height] of [
        [1280, 720],
        [400, 800],
        [1600, 300],
      ]) {
        await page.setViewportSize({ width, height });
        assert.equal(await page.evaluate(() => noinspect.looksOpen()), false, `${width}x${height}`);
      }
    });
    await browser.close();
  }
  {
    const { browser, page } = await open(browserType, 'data-contextmenu data-keys="false" data-blur');
    await test('data-contextmenu blocks right-click, except in form fields; data-keys="false"', async () => {
      const menu = () =>
        page.evaluate(
          () =>
            new Promise((resolve) =>
              window.addEventListener('contextmenu', (e) => resolve(e.defaultPrevented), { once: true }),
            ),
        );
      let blocked = menu();
      await page.click('#text', { button: 'right' });
      assert.equal(await blocked, true);
      blocked = menu();
      await page.click('#field', { button: 'right' });
      assert.equal(await blocked, false);
      assert.deepEqual(await pressAll(page, ['F12']), [false]);
    });
    await test('data-blur does not blur a normal window', async () => {
      assert.equal(await page.evaluate(() => getComputedStyle(document.body).filter), 'none');
    });
    await browser.close();
  }
}

if (failures) {
  console.log(`\n${failures} failed`);
  process.exit(1);
}
console.log('\nall passed');
