const base = require('./jest.base.config.cjs');

module.exports = {
  ...base,
  rootDir: '.',
  testMatch: ['<rootDir>/e2e-critical.e2e-spec.ts', '<rootDir>/app.e2e-spec.ts', '<rootDir>/app.testcontainers.e2e-spec.ts'],
  testTimeout: 30000,
};
