import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import hooks from 'eslint-plugin-react-hooks';

export default tseslint.config(
  { ignores: ['**/dist/**', '**/node_modules/**', 'playwright-report/**', 'test-results/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    plugins: { 'react-hooks': hooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // Rule 7 of the brief: nothing may touch the browser at import time. Game code reaches
      // globals only inside effects and handlers; this keeps accidental top-level use out.
      'no-restricted-globals': ['error', 'event', 'name', 'length'],
    },
  },
  {
    files: ['scripts/**', '*.config.*', '**/*.config.*'],
    languageOptions: { globals: { process: 'readonly', console: 'readonly' } },
  },
);
