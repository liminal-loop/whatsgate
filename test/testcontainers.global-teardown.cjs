const { execFileSync } = require('node:child_process');

module.exports = async () => {
  try {
    const stdout = execFileSync(
      'docker',
      ['ps', '-aq', '--filter', 'label=org.testcontainers=true'],
      { encoding: 'utf8' },
    );

    const containerIds = stdout
      .split(/\r?\n/)
      .map(id => id.trim())
      .filter(Boolean);

    if (containerIds.length === 0) {
      return;
    }

    execFileSync('docker', ['rm', '-f', ...containerIds], { stdio: 'ignore' });
  } catch {
    // Cleanup is best-effort; do not fail test run on teardown cleanup errors.
  }
};
