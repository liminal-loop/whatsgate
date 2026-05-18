import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import { dirname, resolve } from 'path';
import { spawn } from 'child_process';

function parseArgs(argv) {
  const args = { suite: '', config: '', coverage: false, passthrough: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--suite') {
      args.suite = argv[i + 1] ?? '';
      i += 1;
      continue;
    }
    if (token === '--config') {
      args.config = argv[i + 1] ?? '';
      i += 1;
      continue;
    }
    if (token === '--coverage') {
      args.coverage = true;
      continue;
    }
    args.passthrough.push(token);
  }
  return args;
}

const SAFE_SUITE = /^[a-z0-9][a-z0-9-]*$/;

function toCtrf(suite, jestJson) {
  const tests = [];

  for (const file of jestJson.testResults ?? []) {
    for (const assertion of file.assertionResults ?? []) {
      tests.push({
        name: assertion.fullName ?? `${(assertion.ancestorTitles ?? []).join(' ')} ${assertion.title ?? ''}`.trim(),
        status:
          assertion.status === 'passed'
            ? 'passed'
            : assertion.status === 'pending' || assertion.status === 'todo'
              ? 'skipped'
              : 'failed',
        duration: assertion.duration ?? 0,
        filePath: file.name,
        suite: suite,
        message: (assertion.failureMessages ?? []).join('\n').slice(0, 10000),
      });
    }
  }

  return {
    results: {
      tool: {
        name: 'jest',
        version: '30',
      },
      summary: {
        tests: jestJson.numTotalTests ?? tests.length,
        passed: jestJson.numPassedTests ?? tests.filter(t => t.status === 'passed').length,
        failed: jestJson.numFailedTests ?? tests.filter(t => t.status === 'failed').length,
        skipped: jestJson.numPendingTests ?? tests.filter(t => t.status === 'skipped').length,
        start: new Date(jestJson.startTime ?? Date.now()).toISOString(),
        stop: new Date().toISOString(),
      },
      tests,
    },
  };
}

async function main() {
  const parsed = parseArgs(process.argv.slice(2));
  if (!parsed.suite || !parsed.config) {
    throw new Error('Usage: run-jest-with-ctrf --suite <name> --config <path> [--coverage]');
  }

  if (!SAFE_SUITE.test(parsed.suite)) {
    throw new Error(`Invalid suite name \"${parsed.suite}\". Must match ${SAFE_SUITE}`);
  }

  const outDir = resolve('artifacts', 'ctrf');
  mkdirSync(outDir, { recursive: true });

  const jestJsonPath = resolve(outDir, `${parsed.suite}.jest.json`);
  const ctrfPath = resolve(outDir, `${parsed.suite}.ctrf.json`);

  const jestArgs = [
    resolve('node_modules', 'jest', 'bin', 'jest.js'),
    '--config',
    parsed.config,
    '--json',
    '--outputFile',
    jestJsonPath,
    ...parsed.passthrough,
  ];

  if (parsed.coverage) {
    jestArgs.push('--coverage');
  }

  const exitCode = await new Promise(resolveCode => {
    const child = spawn(process.execPath, jestArgs, { stdio: 'inherit', env: process.env });
    child.on('close', code => resolveCode(code ?? 1));
  });

  let ctrf;
  try {
    const parsedJest = JSON.parse(readFileSync(jestJsonPath, 'utf8'));
    ctrf = toCtrf(parsed.suite, parsedJest);
  } catch {
    ctrf = {
      results: {
        tool: { name: 'jest', version: '30' },
        summary: {
          tests: 0,
          passed: 0,
          failed: 1,
          skipped: 0,
          start: new Date().toISOString(),
          stop: new Date().toISOString(),
        },
        tests: [
          {
            name: `suite ${parsed.suite}`,
            status: 'failed',
            suite: parsed.suite,
            message: 'Jest did not produce a JSON report.',
          },
        ],
      },
    };
  }

  mkdirSync(dirname(ctrfPath), { recursive: true });
  writeFileSync(ctrfPath, JSON.stringify(ctrf, null, 2));
  process.exit(exitCode);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
