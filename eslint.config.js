import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist/', 'coverage/', 'node_modules/', 'docs/*.global.js'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    languageOptions: {
      globals: {
        window: 'readonly',
        document: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        console: 'readonly',
        process: 'readonly',
        URL: 'readonly',
      },
    },
    rules: { '@typescript-eslint/no-non-null-assertion': 'off' },
  },
  {
    // Code passed to page.evaluate() runs in the browser page, where these exist.
    files: ['test/browser/**'],
    languageOptions: {
      globals: { document: 'readonly', getComputedStyle: 'readonly', noinspect: 'readonly', navigator: 'readonly' },
    },
  },
);
