import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const FEATURES = ['history', 'cleaning', 'products'];

/** Regras de dependência entre camadas (seção 3.1 da especificação). */
function forbidImports(files, patterns) {
  return {
    files,
    ignores: ['**/*.test.{ts,tsx}'],
    rules: { 'no-restricted-imports': ['error', { patterns }] },
  };
}

const layer = (name, message) => ({ group: [`**/${name}`, `**/${name}/**`], message });

export default tseslint.config(
  { ignores: ['dist', 'dev-dist', 'coverage', 'playwright-report', 'test-results'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    files: ['**/*.{ts,tsx,js,mjs}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/ban-ts-comment': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    files: ['src/**/*.tsx'],
    ignores: ['**/*.test.tsx'],
    rules: { 'react-refresh/only-export-components': 'error' },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/infrastructure/**', '**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'localStorage', message: 'Só a infrastructure acessa o localStorage.' },
        { name: 'sessionStorage', message: 'Só a infrastructure acessa o armazenamento.' },
      ],
      'no-restricted-properties': [
        'error',
        { object: 'window', property: 'localStorage', message: 'Só a infrastructure.' },
      ],
    },
  },
  forbidImports(
    ['src/domain/**'],
    [
      { group: ['react', 'react-*', 'zustand', 'zustand/*'], message: 'domain é puro.' },
      layer('application', 'domain não depende de outras camadas.'),
      layer('infrastructure', 'domain não depende de outras camadas.'),
      layer('features', 'domain não depende de outras camadas.'),
      layer('shared', 'domain não depende de outras camadas.'),
      layer('app', 'domain não depende de outras camadas.'),
    ],
  ),
  forbidImports(
    ['src/application/**'],
    [
      layer('infrastructure', 'application define portas; não conhece a infrastructure.'),
      layer('features', 'application não depende da interface.'),
      layer('shared', 'application não depende da interface.'),
    ],
  ),
  forbidImports(
    ['src/infrastructure/**'],
    [
      layer('features', 'infrastructure não depende da interface.'),
      layer('shared', 'infrastructure não depende da interface.'),
    ],
  ),
  forbidImports(
    ['src/shared/**'],
    [
      layer('infrastructure', 'A interface não acessa a infrastructure.'),
      layer('features', 'shared não depende de features.'),
    ],
  ),
  ...FEATURES.map((feature) =>
    forbidImports(
      [`src/features/${feature}/**`],
      [
        layer('infrastructure', 'A interface não acessa a infrastructure.'),
        layer('features', 'Uma feature não importa outra.'),
        ...FEATURES.filter((other) => other !== feature).map((other) => ({
          group: [`../${other}/**`],
          message: 'Uma feature não importa outra.',
        })),
      ],
    ),
  ),
  prettier,
);
