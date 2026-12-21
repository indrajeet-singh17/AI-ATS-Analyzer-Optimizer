import js from '@eslint/js';
import globals from 'globals';
import hooks from 'eslint-plugin-react-hooks';

export default [
  { ignores: ['dist/**', '.e2e-dist/**', 'coverage/**', 'test-results/**', 'playwright-report/**'] },
  {
    ...js.configs.recommended,
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: { ecmaFeatures: { jsx: true } }
    },
    plugins: { 'react-hooks': hooks },
    rules: {
      ...js.configs.recommended.rules,
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', ignoreRestSiblings: true }],
      'no-empty': ['error', { allowEmptyCatch: true }],
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error'
    }
  },
  // Existing JSX files may retain their legacy React import.
  { files: ['**/*.jsx'], rules: { 'no-unused-vars': ['error', {
    args: 'none', caughtErrors: 'none', ignoreRestSiblings: true, varsIgnorePattern: '^React$'
  }] } },
  // Playwright fixture "use" is unrelated to React hooks; the empty binding is required by Playwright.
  { files: ['e2e/fixtures.js'], rules: { 'react-hooks/rules-of-hooks': 'off', 'no-empty-pattern': 'off' } }
];
