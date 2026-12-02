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
      // Stops the classic slips of using the implicit window.event / name / length globals.
      // (Server-render safety itself is proved by the tests that import and render in Node.)
      'no-restricted-globals': ['error', 'event', 'name', 'length'],
    },
  },
  {
    files: ['scripts/**', 'e2e/**', '*.config.*', '**/*.config.*'],
    rules: { 'no-undef': 'off' },
  },
);
