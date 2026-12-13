/**
 * TechMart — ESLint Flat Configuration
 * Academic and production standards for Node.js backend engineering
 */

module.exports = [
  {
    ignores: [
      'node_modules/**',
      'frontend/css/**',
      'backend/uploads/**',
      'test/fixtures/**',
      'scratch/**'
    ]
  },
  {
    files: ['backend/**/*.js', 'test/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'commonjs',
      globals: {
        console: 'readonly',
        process: 'readonly',
        Buffer: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        setInterval: 'readonly',
        clearInterval: 'readonly',
        Set: 'readonly',
        Map: 'readonly',
        Promise: 'readonly',
        fetch: 'readonly',
        AbortController: 'readonly',
        URL: 'readonly',
        URLSearchParams: 'readonly'
      }
    },
    rules: {
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      'no-console': 'off',
      'no-undef': 'error',
      'semi': ['error', 'always'],
      'quotes': ['warn', 'single', { avoidEscape: true }],
      'eqeqeq': ['error', 'always', { null: 'ignore' }]
    }
  }
];
