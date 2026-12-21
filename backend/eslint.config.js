const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
  { ignores: ['coverage/**'] },
  js.configs.recommended,
  {
    files: ['**/*.js'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node },
    rules: {
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', ignoreRestSiblings: true }],
      'no-empty': ['error', { allowEmptyCatch: true }]
    }
  },
  // This boundary intentionally discards sensitive upstream errors.
  { files: ['src/utils/jsonValidator.js'], rules: { 'preserve-caught-error': 'off' } },
  // Normalization explicitly strips unsafe control characters.
  { files: ['src/utils/textNormalization.js'], rules: { 'no-control-regex': 'off' } }
];
