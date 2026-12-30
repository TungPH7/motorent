import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import tseslint from 'typescript-eslint';
import checkFile from 'eslint-plugin-check-file';
import importX from 'eslint-plugin-import-x';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import prettierRecommended from 'eslint-plugin-prettier/recommended';

// Layers depend one way: shared → features → app (from the SC1 template).
// - shared folders: reusable infrastructure that never knows about features or app;
// - features/<name>: one domain each, importing shared code and itself only;
// - app: the composition root, the only place that puts features together.
const SHARED_DIRS = ['components', 'config', 'i18n', 'lib', 'styles', 'testing'];

// Each feature stands alone: a new feature is one more name here.
const FEATURES = ['site', 'chat', 'bikes'];

const boundaryZones = [
  ...SHARED_DIRS.map((dir) => ({
    target: `./src/${dir}`,
    from: ['./src/features', './src/app'],
    message: `Shared code (src/${dir}) must not import features or app (shared → features → app).`,
  })),
  {
    target: './src/features',
    from: './src/app',
    message: 'Features must not import app: put features together in app.',
  },
  ...FEATURES.map((name) => ({
    target: `./src/features/${name}`,
    from: './src/features',
    except: [`./${name}`],
    message: 'No imports across features: move shared code to src/* or put them together in app.',
  })),
];

// The page stops these events at the window, before React or any element hears them
// (src/components/quiet-motion-events): a handler would wait for ever. A handler in a props spread
// is not caught here.
const NO_MOTION_HANDLERS = [
  'JSXAttribute[name.name=/^on(Animation|Transition)/]',
  "CallExpression[callee.property.name='addEventListener'][arguments.0.value=/^(webkit)?(animation|transition)/i]",
  'AssignmentExpression[left.property.name=/^on(webkit)?(animation|transition)/]',
].map((selector) => ({
  selector,
  message:
    'Never called: animation and transition events stop at the window (quiet-motion-events).',
}));

const NO_INNER_HTML = {
  selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
  message: 'XSS risk: no dangerouslySetInnerHTML; let React escape the text.',
};

export default tseslint.config(
  {
    ignores: [
      '.next/**',
      'out/**',
      'coverage/**',
      'test-results/**',
      'playwright-report/**',
      'next-env.d.ts',
    ],
  },

  // Next.js base: react, react-hooks, jsx-a11y, @next/next, core web vitals, TypeScript.
  ...nextVitals,
  ...nextTs,

  // Type-aware rules, kebab-case names, no barrel files.
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: { 'check-file': checkFile },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      // A leading underscore marks a parameter kept on purpose but unused.
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
      // Pairs with verbatimModuleSyntax: type-only imports are dropped by the bundler.
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'check-file/filename-naming-convention': [
        'error',
        { '**/*.{ts,tsx}': 'KEBAB_CASE' },
        { ignoreMiddleExtensions: true },
      ],
      // Next decides folder names under src/app ([param], (group), @slot).
      'check-file/folder-naming-convention': ['error', { 'src/!(app)/**/': 'KEBAB_CASE' }],
      'check-file/no-index': 'error',
    },
  },

  // Layer boundaries and no import cycles; the TS resolver follows the `~` alias.
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { 'import-x': importX },
    settings: {
      'import-x/resolver-next': [createTypeScriptImportResolver({ project: './tsconfig.json' })],
    },
    rules: {
      'import-x/no-restricted-paths': ['error', { zones: boundaryZones }],
      'import-x/no-cycle': ['error', { ignoreExternal: true }],
    },
  },

  // dangerouslySetInnerHTML is the first XSS vector: only the files listed here may use it, each
  // writing a value it built itself (the inline scripts, JSON-LD, the price list's letter tiles,
  // where tiles-html.ts escapes each letter).
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: { 'no-restricted-syntax': ['error', ...NO_MOTION_HANDLERS, NO_INNER_HTML] },
  },
  {
    files: [
      'src/components/theme/theme-first-frame.tsx',
      'src/components/quiet-motion-events/quiet-motion-events.tsx',
      'src/components/seo/json-ld.tsx',
      'src/features/prices/components/price-board/board-tiles.tsx',
    ],
    rules: { 'no-restricted-syntax': ['error', ...NO_MOTION_HANDLERS] },
  },

  // The social image card is drawn by next/og, which takes plain <img> (data URLs); next/image
  // does not exist there.
  {
    files: ['src/components/seo/og-card/og-card.tsx'],
    rules: { '@next/next/no-img-element': 'off' },
  },

  // Google's gtag stub must push the `arguments` object itself: gtag.js ignores plain arrays for
  // some commands, so a rest parameter will not do.
  {
    files: ['src/lib/measurement/gtag-stub.ts'],
    rules: { 'prefer-rest-params': 'off' },
  },

  // Config files run in Node, outside the TS program.
  {
    files: ['**/*.{js,mjs,cjs}'],
    extends: [tseslint.configs.disableTypeChecked],
  },

  // Declaration files need value imports for `typeof` (global.d.ts reads messages/en.json).
  {
    files: ['**/*.d.ts'],
    rules: { '@typescript-eslint/consistent-type-imports': 'off' },
  },

  // Formatting is a lint error (Prettier), and rules Prettier owns are off: must stay last.
  prettierRecommended,
  // Git may check files out with CRLF on Windows.
  { rules: { 'prettier/prettier': ['error', { endOfLine: 'auto' }] } },
);
