import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/**', 'vendor/**', 'legacy/**', 'docs/**', 'make_icons.py', 'sw.js'] },
  js.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: { ...globals.browser, React: 'readonly', ReactDOM: 'readonly', htm: 'readonly' },
    },
    rules: { 'no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' }] },
  },
  { files: ['tests/**/*.js', 'eslint.config.js'], languageOptions: { globals: { ...globals.node } } },
  { files: ['storage-shim.js'], languageOptions: { sourceType: 'script' } },
];
