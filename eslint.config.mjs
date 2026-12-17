import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import stylistic from '@stylistic/eslint-plugin';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import jsdoc from 'eslint-plugin-jsdoc';
import noAliasConstant from './tools/eslint-rules/no-alias-constant.mjs';
import noMagicNumbers from './tools/eslint-rules/no-magic-numbers.mjs';
import onePublicClass from './tools/eslint-rules/one-public-class.mjs';
import yieldScriptSteps from './tools/eslint-rules/yield-script-steps.mjs';

const maintainedFiles = [
  'src/**/*.ts',
  'examples/**/*.ts',
  'tests/**/*.mjs',
  'tools/*.mjs',
  '*.mjs',
];

/** The numbers that need no name. */
const unnamedNumbers = {
  // 10 is the base of a decimal place, 100 the whole of a percentage, 1000 the milliseconds of a second.
  ignore: [-1, 0, 1, 2, 10, 100, 1000],
  ignoreArrayIndexes: true,
  ignoreNumericLiteralTypes: true,
  ignoreEnums: true,
  ignoreReadonlyClassProperties: true,
  ignoreDefaultValues: true,
  ignoreTypeIndexes: true,
};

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
    files: ['src/**/*.ts', 'examples/**/*.ts'],
    plugins: {
      script: { rules: { 'yield-steps': yieldScriptSteps } },
      names: {
        rules: { 'no-alias-constant': noAliasConstant, 'no-magic-numbers': noMagicNumbers },
      },
    },
    rules: { 'script/yield-steps': 'error', 'names/no-alias-constant': 'error' },
  },
  {
    // What a component is made of shows in its file names. The two files are being split on their own.
    files: ['src/**/*.ts', 'examples/**/*.ts'],
    ignores: ['src/game.ts', 'src/testing.ts'],
    plugins: { files: { rules: { 'one-public-class': onePublicClass } } },
    rules: { 'files/one-public-class': 'error' },
  },
  {
    // A game draws every random number from the source it is given, in the order the original does, and
    // the replays rely on that order: only the source itself (randomInteger in utils.ts) and the output's noise, which
    // no replay compares, call Math.random.
    files: ['src/**/*.ts', 'examples/**/*.ts'],
    ignores: ['src/audio/browser-output.ts', 'src/utils.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        {
          object: 'Math',
          property: 'random',
          message: "Draw from the game's random source (this.chance), never Math.random",
        },
      ],
    },
  },
  {
    // What way a unit faces and moves is changed by `face(mode)`, which keeps the two as the original
    // does; only the base of the units (unit.ts) and the action cycle write them.
    files: ['src/units/**/*.ts', 'examples/**/*.ts'],
    ignores: ['src/units/unit.ts', 'src/units/action-cycle.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "AssignmentExpression[left.type='MemberExpression'][left.object.property.name='state'][left.property.name=/^(facing|direction)$/]",
          message:
            'A unit turns with this.face(mode); it never writes state.facing or state.direction',
        },
      ],
    },
  },
  {
    files: ['tests/**/*.mjs', 'tools/*.mjs', '*.mjs'],
    languageOptions: { globals: globals.node },
  },
  {
    // Every number in the code has a name that says what it is in the game, or sits beside its key in
    // authored data. Every folder is held to it.
    files: ['src/**/*.ts', 'examples/**/*.ts'],
    rules: { '@typescript-eslint/no-magic-numbers': ['error', unnamedNumbers] },
  },
  {
    // Where sounds are written, a number given to the composer is a note's length: the same rule, but for those.
    files: ['src/sounds/**/*.ts', 'examples/**/*.ts'],
    rules: {
      '@typescript-eslint/no-magic-numbers': 'off',
      'names/no-magic-numbers': ['error', unnamedNumbers],
    },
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
