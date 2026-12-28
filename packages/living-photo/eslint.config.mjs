// @ts-check
import eslint from '@eslint/js';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['eslint.config.mjs'] },
  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  eslintPluginPrettierRecommended,
  {
    languageOptions: {
      globals: { ...globals.browser },
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      // The site stops these events at the window (apps/web, quiet-motion-events): a handler would
      // wait for ever. Keep in step with apps/web/eslint.config.mjs.
      'no-restricted-syntax': [
        'error',
        "CallExpression[callee.property.name='addEventListener'][arguments.0.value=/^(webkit)?(animation|transition)/i]",
        'AssignmentExpression[left.property.name=/^on(webkit)?(animation|transition)/]',
      ],
      'prettier/prettier': ['error', { endOfLine: 'auto' }],
    },
  },
);
