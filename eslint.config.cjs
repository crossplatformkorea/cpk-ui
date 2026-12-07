const path = require('path');
const eslintRecommended = require('@eslint/js');
const typescriptPlugin = require('@typescript-eslint/eslint-plugin');
const typescriptParser = require('@typescript-eslint/parser');
const prettierPlugin = require('eslint-plugin-prettier');
const reactPlugin = require('eslint-plugin-react');

const commonGlobals = {
  __dirname: 'readonly',
  module: 'readonly',
  require: 'readonly',
  process: 'readonly',
  Buffer: 'readonly',
  console: 'readonly',
  JSX: 'readonly', // JSX 전역 변수
};

const commonRules = {
  'react/jsx-uses-react': 'off',
  'react/react-in-jsx-scope': 'off',
  'prettier/prettier': 'warn',
  'no-console': ['warn', {allow: ['warn', 'error']}],
  'no-debugger': 'warn',
};

module.exports = [
  eslintRecommended.configs.recommended,

  {
    ignores: [
      'lib/**/*',
      'doc-build/**/*',
      'storybook-static/**/*',
      'node_modules/**/*',
      '.expo/**/*',
      'web-build/**/*',
      'dist/**/*',
      'build/**/*',
      'coverage/**/*',
      // A separate app with its own dependencies; the consumer smoke test
      // typechecks it against the packed package.
      'examples/**/*.ts',
      'examples/**/*.tsx',
    ],
  },

  // JavaScript 설정
  {
    files: [
      '*.js',
      '*.jsx',
      'scripts/**/*.js',
      '.storybook/**/*.js',
      'examples/**/*.js',
    ],
    languageOptions: {
      sourceType: 'commonjs',
      globals: commonGlobals,
    },
    plugins: {
      prettier: prettierPlugin,
      react: reactPlugin,
    },
    rules: {
      ...commonRules,
    },
  },

  {
    files: ['scripts/**/*.js'],
    rules: {
      'no-console': 'off',
    },
  },

  // TypeScript 설정
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      sourceType: 'module',
      parser: typescriptParser,
      parserOptions: {
        // tsconfig.json leaves the tests out; this one has every file.
        // eslint-disable-next-line no-undef
        project: path.resolve(__dirname, './tsconfig.eslint.json'),
      },
      globals: commonGlobals,
    },
    plugins: {
      '@typescript-eslint': typescriptPlugin,
      prettier: prettierPlugin,
      react: reactPlugin,
    },
    rules: {
      ...commonRules,
      ...typescriptPlugin.configs.recommended.rules,
      // TypeScript reports undefined names itself, and knows the globals.
      'no-undef': 'off',
      // 38 uses predate linting of src; new ones show up in review as warnings
      // until those are typed.
      '@typescript-eslint/no-explicit-any': 'warn',
      // React Native loads fonts and images through require().
      '@typescript-eslint/no-require-imports': [
        'error',
        {allow: ['\\.(otf|ttf|png|jpe?g)$']},
      ],
      '@typescript-eslint/no-use-before-define': 'off',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          vars: 'all',
          args: 'after-used',
          ignoreRestSiblings: true,
          argsIgnorePattern: '^_',
        },
      ],
      '@typescript-eslint/no-floating-promises': 'warn',
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      '@typescript-eslint/consistent-type-imports': [
        'warn',
        {
          prefer: 'type-imports',
          fixStyle: 'inline-type-imports',
        },
      ],
    },
  },

  // Tests, their setup and the Storybook entry files require() modules inside
  // jest.mock factories and generated code.
  {
    files: [
      '**/*.test.ts',
      '**/*.test.tsx',
      'test/**/*.ts',
      'test/**/*.tsx',
      'src/test/**/*.tsx',
      '.ondevice/**/*.ts',
      '**/*.stories.tsx',
    ],
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
];
