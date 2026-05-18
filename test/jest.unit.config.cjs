const base = require('./jest.base.config.cjs');

module.exports = {
  ...base,
  rootDir: '..',
  testMatch: ['<rootDir>/src/**/*.spec.ts'],
  collectCoverageFrom: [
    '<rootDir>/src/common/services/logger.service.ts',
    '<rootDir>/src/modules/auth/auth.service.ts',
    '<rootDir>/src/modules/auth/guards/api-key.guard.ts',
    '<rootDir>/src/modules/health/health.controller.ts',
    '<rootDir>/src/modules/queue/processors/webhook.processor.ts',
    '<rootDir>/src/modules/webhook/utils/idempotency.util.ts',
  ],
  coverageDirectory: '<rootDir>/coverage/unit',
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
};
