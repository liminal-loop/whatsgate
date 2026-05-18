#!/usr/bin/env node

import { existsSync, readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const warn = msg => {
  console.log(`::warning title=SDD Advisory::${msg}`);
};

const info = msg => {
  console.log(`[sdd] ${msg}`);
};

const normalizePath = p => p.replace(/^\.\//, '').trim();

const extractPathFromValue = value => {
  const trimmed = value.trim();
  if (!trimmed || /^n\/a/i.test(trimmed)) {
    return null;
  }

  // Markdown link: [text](path)
  const markdownMatch = trimmed.match(/\[[^\]]+\]\(([^)]+)\)/);
  if (markdownMatch?.[1]) {
    return normalizePath(markdownMatch[1]);
  }

  // Bare path fallback
  if (/^(spec|docs|src|test|\.github)\//.test(trimmed)) {
    return normalizePath(trimmed);
  }

  return null;
};

const validatePullRequestBodyArtifacts = () => {
  const eventPath = process.env.GITHUB_EVENT_PATH;
  if (!eventPath || !existsSync(eventPath)) {
    info('No GitHub event payload found; skipping PR body artifact checks.');
    return;
  }

  try {
    const event = JSON.parse(readFileSync(eventPath, 'utf-8'));
    const body = event?.pull_request?.body;
    if (!body || typeof body !== 'string') {
      warn('Pull request body is empty. Add Spec-Driven artifact links or provide N/A with reason.');
      return;
    }

    const requiredFields = [
      'Feature Spec',
      'Technical Design',
      'Implementation Plan',
      'Acceptance Criteria',
    ];

    for (const field of requiredFields) {
      const line = body
        .split('\n')
        .find(l => l.trim().toLowerCase().startsWith(`- ${field.toLowerCase()}:`));

      if (!line) {
        warn(`Missing PR body field: "${field}" under Spec-Driven Artifacts.`);
        continue;
      }

      const value = line.split(':').slice(1).join(':').trim();
      if (!value) {
        warn(`PR body field "${field}" is empty. Add a file path/link or N/A with reason.`);
        continue;
      }

      if (/^n\/a/i.test(value) && value.length <= 3) {
        warn(`PR body field "${field}" uses N/A without a reason.`);
        continue;
      }

      const artifactPath = extractPathFromValue(value);
      if (!artifactPath) {
        if (!/^n\/a/i.test(value)) {
          warn(`PR body field "${field}" has an unrecognized value format: "${value}".`);
        }
        continue;
      }

      if (!existsSync(artifactPath)) {
        warn(`PR body field "${field}" points to missing file: ${artifactPath}`);
      }
    }
  } catch {
    warn('Failed to parse pull request event payload for SDD artifact checks.');
  }
};

const required = [
  'spec/README.md',
  'spec/templates/feature-spec.md',
  'spec/templates/technical-design.md',
  'spec/templates/implementation-plan.md',
  'spec/templates/acceptance-criteria.md',
];

for (const path of required) {
  if (!existsSync(path)) {
    warn(`Missing required SDD file: ${path}`);
  }
}

let changed = [];
try {
  const eventPath = process.env.GITHUB_EVENT_PATH;
  let diffRange = 'HEAD~1..HEAD';

  if (eventPath && existsSync(eventPath)) {
    try {
      const event = JSON.parse(readFileSync(eventPath, 'utf-8'));
      const baseSha = event?.pull_request?.base?.sha;
      const headSha = event?.pull_request?.head?.sha;
      if (baseSha && headSha) {
        diffRange = `${baseSha}..${headSha}`;
      }
    } catch {
      info('Could not parse GitHub event payload for diff range; falling back to HEAD~1..HEAD.');
    }
  }

  const output = execSync(`git diff --name-only ${diffRange}`, {
    encoding: 'utf-8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  changed = output
    .split('\n')
    .map(s => s.trim())
    .filter(Boolean);
} catch {
  info('Could not read changed files from git diff; skipping changed-file checks.');
}

const touchesBackend = changed.some(p => p.startsWith('src/modules/'));
const touchesEntity = changed.some(p => /entity\.ts$/.test(p));

if (touchesBackend) {
  if (!existsSync('spec/features') || !existsSync('spec/designs') || !existsSync('spec/plans') || !existsSync('spec/acceptance')) {
    warn('Backend module changes detected. Create feature/design/plan/acceptance docs under spec/.');
  }
}

if (touchesEntity) {
  warn('Entity change detected. Ensure Data and Persistence Notes are updated in your feature spec/design.');
}

if (process.env.GITHUB_EVENT_NAME === 'pull_request') {
  validatePullRequestBodyArtifacts();
}

info('SDD advisory validation completed.');
