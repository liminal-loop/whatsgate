const base = require('./jest.base.config.cjs');

module.exports = {
  ...base,
  rootDir: '..',
  testMatch: ['<rootDir>/test/rest-api-contract.e2e-spec.ts'],
};
