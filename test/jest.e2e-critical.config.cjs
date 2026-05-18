const base = require('./jest.base.config.cjs');

module.exports = {
  ...base,
  rootDir: '.',
  setupFiles: ['<rootDir>/testcontainers.session-setup.cjs'],
  globalTeardown: '<rootDir>/testcontainers.global-teardown.cjs',
  testMatch: ['<rootDir>/e2e-critical.e2e-spec.ts', '<rootDir>/app.e2e-spec.ts', '<rootDir>/app.testcontainers.e2e-spec.ts'],
  testTimeout: 30000,
};
