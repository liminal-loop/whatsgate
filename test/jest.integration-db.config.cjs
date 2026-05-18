const base = require('./jest.base.config.cjs');

module.exports = {
  ...base,
  rootDir: '..',
  testMatch: ['<rootDir>/test/integration/db/**/*.integration-spec.ts'],
  collectCoverageFrom: ['<rootDir>/test/integration/db/db-probe.ts'],
  coverageDirectory: '<rootDir>/coverage/integration-db',
  coverageThreshold: {
    global: {
      branches: 100,
      functions: 100,
      lines: 100,
      statements: 100,
    },
  },
};
