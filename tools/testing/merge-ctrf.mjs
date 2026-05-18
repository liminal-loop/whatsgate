import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'fs';
import { join, resolve } from 'path';

function collectCtrfFiles(root) {
  const files = [];
  const stack = [root];

  while (stack.length > 0) {
    const current = stack.pop();
    if (!current || !existsSync(current)) {
      continue;
    }

    for (const name of readdirSync(current, { withFileTypes: true })) {
      const next = join(current, name.name);
      if (name.isDirectory()) {
        stack.push(next);
      } else if (name.isFile() && name.name.endsWith('.ctrf.json')) {
        files.push(next);
      }
    }
  }

  return files.sort();
}

function summarize(merged) {
  const summary = merged.results.summary;
  return [
    '# WhatsGate Test Report',
    '',
    `- Total tests: ${summary.tests}`,
    `- Passed: ${summary.passed}`,
    `- Failed: ${summary.failed}`,
    `- Skipped: ${summary.skipped}`,
    `- Started: ${summary.start}`,
    `- Finished: ${summary.stop}`,
    '',
  ].join('\n');
}

function toIsoOrEmpty(value) {
  const ms = Date.parse(value ?? '');
  return Number.isNaN(ms) ? null : ms;
}

function sanitizeTest(test) {
  return {
    name: String(test?.name ?? '').slice(0, 500),
    status: ['passed', 'failed', 'skipped'].includes(test?.status) ? test.status : 'failed',
    duration: Number.isFinite(Number(test?.duration)) ? Number(test.duration) : 0,
    filePath: String(test?.filePath ?? '').slice(0, 1000),
    suite: String(test?.suite ?? '').slice(0, 100),
    message: String(test?.message ?? '').slice(0, 10000),
  };
}

function main() {
  const inputDir = resolve(process.argv[2] ?? './artifacts/ci');
  const outputDir = resolve(process.argv[3] ?? './artifacts/reports');
  let ctrfFiles = collectCtrfFiles(inputDir);

  if (ctrfFiles.length === 0) {
    const localFallback = resolve('./artifacts/ctrf');
    ctrfFiles = collectCtrfFiles(localFallback);
  }

  if (ctrfFiles.length === 0) {
    throw new Error(`No CTRF files found in ${inputDir} or fallback artifacts/ctrf`);
  }

  const tests = [];
  const starts = [];
  const stops = [];
  for (const file of ctrfFiles) {
    const parsed = JSON.parse(readFileSync(file, 'utf8'));
    const summary = parsed.results?.summary ?? {};
    const startMs = toIsoOrEmpty(summary.start);
    const stopMs = toIsoOrEmpty(summary.stop);
    if (startMs !== null) starts.push(startMs);
    if (stopMs !== null) stops.push(stopMs);

    for (const test of parsed.results?.tests ?? []) {
      tests.push(sanitizeTest(test));
    }
  }

  const mergedStart = starts.length > 0 ? new Date(Math.min(...starts)).toISOString() : new Date().toISOString();
  const mergedStop = stops.length > 0 ? new Date(Math.max(...stops)).toISOString() : new Date().toISOString();

  const merged = {
    results: {
      tool: {
        name: 'whatsgate-ctrf-merge',
        version: '1',
      },
      summary: {
        tests: tests.length,
        passed: tests.filter(t => t.status === 'passed').length,
        failed: tests.filter(t => t.status === 'failed').length,
        skipped: tests.filter(t => t.status === 'skipped').length,
        start: mergedStart,
        stop: mergedStop,
      },
      tests,
    },
  };

  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, 'overall.ctrf.json'), JSON.stringify(merged, null, 2));
  writeFileSync(join(outputDir, 'overall-summary.md'), summarize(merged));

  console.log(`Merged ${ctrfFiles.length} CTRF files into ${outputDir}`);
}

main();
