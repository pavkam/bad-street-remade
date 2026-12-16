import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import stylistic from '@stylistic/eslint-plugin';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import jsdoc from 'eslint-plugin-jsdoc';

const maintainedFiles = [
  'src/**/*.ts',
  'examples/**/*.ts',
  'tests/**/*.mjs',
  'tools/*.mjs',
  '*.mjs',
];

export default tseslint.config(
  {
    ignores: ['.analysis/**', '.worktrees/**', 'test-results/**', 'dist/**', 'node_modules/**'],
  },
  { linterOptions: { reportUnusedDisableDirectives: 'error' } },
  { ...js.configs.recommended, files: maintainedFiles },
  ...tseslint.configs.strictTypeChecked.map((config) => ({
    ...config,
    files: ['src/**/*.ts', 'examples/**/*.ts'],
  })),
  ...tseslint.configs.stylisticTypeChecked.map((config) => ({
    ...config,
    files: ['src/**/*.ts', 'examples/**/*.ts'],
  })),
  {
    files: ['src/**/*.ts', 'examples/**/*.ts'],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
      globals: globals.browser,
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/consistent-type-exports': 'error',
      '@typescript-eslint/explicit-function-return-type': [
        'error',
        { allowExpressions: true, allowTypedFunctionExpressions: true },
      ],
      '@typescript-eslint/switch-exhaustiveness-check': [
        'error',
        { considerDefaultExhaustiveForUnions: true },
      ],
      '@typescript-eslint/no-import-type-side-effects': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
    },
  },
  {
    files: ['tests/**/*.mjs', 'tools/*.mjs', '*.mjs'],
    languageOptions: { globals: globals.node },
  },
  {
    files: [
      'src/game/actors/**/*.ts',
      'src/game/levels/appearance.ts',
      'src/game/rendering/scene/colors.ts',
      'src/game/random.ts',
      'src/game/input/keyboard.ts',
      'src/game/clock.ts',
    ],
    rules: {
      '@typescript-eslint/no-magic-numbers': [
        'error',
        { ignore: [-1, 0, 1, 2], ignoreArrayIndexes: true, ignoreNumericLiteralTypes: true },
      ],
    },
  },
  {
    // A family's authored declarations (poses, moves, spawn) are numbers by nature, like src/data.
    files: [
      'src/game/actors/*/poses.ts',
      'src/game/actors/*/*moves.ts',
      'src/game/actors/*/spawn.ts',
      'src/game/actors/*/hits.ts',
      'src/game/actors/interactions.ts',
    ],
    rules: { '@typescript-eslint/no-magic-numbers': 'off' },
  },
  prettier,
  {
    files: maintainedFiles,
    plugins: { '@stylistic': stylistic, jsdoc },
    rules: {
      curly: ['error', 'all'],
      'no-duplicate-imports': ['error', { allowSeparateTypeImports: true }],
      'sort-imports': ['error', { ignoreDeclarationSort: true, ignoreCase: true }],
      '@stylistic/lines-between-class-members': [
        'error',
        'always',
        { exceptAfterSingleLine: true },
      ],
      eqeqeq: ['error', 'always'],
      'no-var': 'error',
      'prefer-const': 'error',
      'prefer-template': 'error',
      'object-shorthand': ['error', 'always'],
      'one-var': ['error', 'never'],
      'no-else-return': 'error',
      'no-lonely-if': 'error',
      'no-implicit-coercion': 'error',
      'no-return-assign': 'error',
      'no-param-reassign': ['error', { props: false }],
      'no-throw-literal': 'error',
      'no-useless-return': 'error',
      'no-useless-concat': 'error',
      'no-unneeded-ternary': 'error',
      'no-constant-binary-expression': 'error',
      'no-promise-executor-return': 'error',
      'no-constructor-return': 'error',
      'no-self-compare': 'error',
      'prefer-object-spread': 'error',
      'prefer-promise-reject-errors': 'error',
      radix: ['error', 'always'],
      'jsdoc/check-alignment': 'error',
      'jsdoc/check-tag-names': 'error',
      'jsdoc/no-undefined-types': 'error',
      '@stylistic/padding-line-between-statements': [
        'error',
        { blankLine: 'always', prev: '*', next: ['return', 'throw', 'try', 'function', 'class'] },
        { blankLine: 'always', prev: ['const', 'let'], next: '*' },
        { blankLine: 'any', prev: ['const', 'let'], next: ['const', 'let'] },
        { blankLine: 'always', prev: ['block-like'], next: '*' },
        { blankLine: 'always', prev: '*', next: ['if', 'for', 'while', 'switch'] },
        { blankLine: 'always', prev: ['type', 'interface'], next: '*' },
        { blankLine: 'always', prev: 'import', next: '*' },
        { blankLine: 'any', prev: 'import', next: 'import' },
      ],
    },
  },
);
