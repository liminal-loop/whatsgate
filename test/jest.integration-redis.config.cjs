const base = require('./jest.base.config.cjs');

module.exports = {
  ...base,
  rootDir: '..',
  setupFiles: ['<rootDir>/test/testcontainers.session-setup.cjs'],
  globalTeardown: '<rootDir>/test/testcontainers.global-teardown.cjs',
  testMatch: ['<rootDir>/test/integration/redis/**/*.integration-spec.ts'],
  collectCoverageFrom: ['<rootDir>/test/integration/redis/redis-probe.ts'],
  coverageDirectory: '<rootDir>/coverage/integration-redis',
  coverageThreshold: {
    global: {
      branches: 100,
      functions: 100,
      lines: 100,
      statements: 100,
    },
  },
};
