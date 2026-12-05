// Builds the demo site in _site/: the demo page and the freshly built classic script. Used by the Pages workflow.
import { cpSync, mkdirSync, rmSync } from 'node:fs';

const NAME = 'noinspect';
rmSync('_site', { recursive: true, force: true });
mkdirSync('_site');
cpSync('demo', '_site', { recursive: true });
cpSync(`dist/${NAME}.global.js`, `_site/${NAME}.global.js`);
console.log(`Demo built in _site/. Open _site/index.html in a browser.`);
