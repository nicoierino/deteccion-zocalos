import js from '@eslint/js';
import nodo from 'eslint-plugin-n';
import seguridad from 'eslint-plugin-security';
import globals from 'globals';

export default [
  { ignores: ['node_modules/', 'coverage/', 'resultados/'] },
  js.configs.recommended,
  nodo.configs['flat/recommended-module'],
  seguridad.configs.recommended,
  {
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: globals.node },
    rules: {
      curly: ['error', 'all'],
      eqeqeq: 'error',
      'no-var': 'error',
      'prefer-const': 'error',
      'n/prefer-node-protocol': 'error',
      'n/no-process-exit': 'error',
      // Los índices son numéricos y las rutas salen de los catálogos validados: estas dos reglas solo darían falsos avisos.
      'security/detect-object-injection': 'off',
      'security/detect-non-literal-fs-filename': 'off',
    },
  },
];
