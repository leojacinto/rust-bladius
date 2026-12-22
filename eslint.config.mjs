import js from '@eslint/js';
import globals from 'globals';
import babelParser from '@babel/eslint-parser';
import aiuxStyle from '@servicenow/eslint-plugin-aiux-style';
import aiuxApp from '@servicenow/eslint-plugin-aiux-app';
import aiuxA11y from '@servicenow/eslint-plugin-aiux-a11y';
import aiuxI18n from '@servicenow/eslint-plugin-aiux-i18n';
import {rules as ssrRules} from '@servicenow/eslint-plugin-aiux-ssr';

const ssrPlugin = {rules: ssrRules};

const babelLanguageOptions = {
  ecmaVersion: 'latest',
  sourceType: 'module',
  parser: babelParser,
  parserOptions: {
    requireConfigFile: false,
    babelOptions: {
      plugins: [['@babel/plugin-proposal-decorators', {version: '2023-05'}]]
    }
  },
  globals: {...globals.browser, ...globals.node, ...globals.es2021}
};

export default [
  {
    ignores: [
      'node_modules/**',
      'dist/**',
      'dist-metadata/**',
      '.aix/**',
      '.now/**',
      'coverage/**',
      'target/**',
      'rust/**',
      'src/lux/wasm/**',
      'src/server/sp-widget/**',
      'screenshots/**',
      '.types/**',
      '@types/**'
    ]
  },
  js.configs.recommended,
  {
    files: ['**/*.js', '**/*.mjs'],
    languageOptions: babelLanguageOptions,
    rules: {
      'no-unused-vars': [
        'error',
        {argsIgnorePattern: '^_', caughtErrors: 'none'}
      ]
    }
  },
  ...aiuxStyle.recommended,
  ...aiuxApp.recommended,
  ...aiuxA11y.recommended,
  ...aiuxI18n.flatConfigs.recommended,
  {
    files: [
      'src/lux/application.js',
      'src/lux/pages/**/*.js',
      'src/lux/components/**/*.js',
      'src/lux/loaders/**/*.js'
    ],
    ignores: ['**/__tests__/**', '**/*.test.js'],
    plugins: {'@servicenow/aiux-ssr': ssrPlugin},
    rules: {
      '@servicenow/aiux-ssr/no-browser-globals-in-render': 'error',
      '@servicenow/aiux-ssr/no-dom-reads-in-render': 'error',
      '@servicenow/aiux-ssr/no-non-deterministic-apis': 'error',
      '@servicenow/aiux-ssr/no-side-effects-in-render': 'error',
      '@servicenow/aiux-ssr/no-side-effects-in-constructor': 'error',
      '@servicenow/aiux-ssr/no-module-level-browser-access': 'error',
      '@servicenow/aiux-ssr/prefer-isserver-guard': 'warn',
      '@servicenow/aiux-ssr/prefer-nothing': 'warn'
    }
  }
];
