import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { evaluateAuditReports, parseAuditReport } from '../scripts/check-dependency-audit.mjs';
import { validatePackedArtifact } from '../scripts/validate-packed-artifact.mjs';
import { verifyReleaseTag } from '../scripts/verify-release-tag.mjs';

interface SubprocessResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

function runNode(
  args: string[],
  options: { cwd?: string; env?: NodeJS.ProcessEnv } = {},
): Promise<SubprocessResult> {
  return new Promise((resolvePromise, rejectPromise) => {
    execFile(
      process.execPath,
      args,
      { cwd: options.cwd, env: options.env, encoding: 'utf8' },
      (error, stdout, stderr) => {
        if (!error) {
          resolvePromise({ status: 0, stdout, stderr });
          return;
        }
        const code = (error as NodeJS.ErrnoException & { code?: number | string }).code;
        if (typeof code === 'number') {
          resolvePromise({ status: code, stdout, stderr });
          return;
        }
        rejectPromise(error);
      },
    );
  });
}

const REPO_ROOT = resolve('.');
const VERIFY_RELEASE_SCRIPT = resolve(REPO_ROOT, 'scripts', 'verify-release-tag.mjs');
const TEST_PACKED_SCRIPT = resolve(REPO_ROOT, 'scripts', 'test-packed-package.mjs');
const AUDIT_SCRIPT = resolve(REPO_ROOT, 'scripts', 'check-dependency-audit.mjs');

const VALID_CHANGELOG = [
  '# Changelog',
  '',
  '## [Unreleased]',
  '',
  '## [0.3.0] - 2026-08-17',
  '',
  '### Added',
  '- Baseline.',
  '',
  '[Unreleased]: https://github.com/NeoCognitus70/hand-baked-screenplay-pattern/compare/v0.3.0...HEAD',
  '[0.3.0]: https://github.com/NeoCognitus70/hand-baked-screenplay-pattern/compare/v0.2.0...v0.3.0',
  '',
].join('\n');

function auditJson(counts: Partial<Record<'info' | 'low' | 'moderate' | 'high' | 'critical', number>>) {
  return {
    auditReportVersion: 2,
    metadata: {
      vulnerabilities: {
        info: counts.info ?? 0,
        low: counts.low ?? 0,
        moderate: counts.moderate ?? 0,
        high: counts.high ?? 0,
        critical: counts.critical ?? 0,
      },
    },
  };
}

/**
 * Validates workflow governance invariants:
 * - every `uses:` reference pins a 40-char lowercase hex commit SHA with a `# vN` tag comment;
 * - every `actions/checkout` step declares `persist-credentials: false`;
 * - every job under `jobs:` declares a positive `timeout-minutes`;
 * - `release.yml`'s `verify-and-pack` job never holds `contents: write`.
 */
export function validateWorkflowGovernance(filename: string, yaml: string): string[] {
  const errors: string[] = [];
  const lines = yaml.replace(/\r\n/g, '\n').split('\n');

  const usesPattern = /^\s*(?:-\s*)?uses:\s*(\S+)(.*)$/;
  const pinnedShaPattern = /^[^@\s]+@[0-9a-f]{40}$/;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const match = usesPattern.exec(line);
    if (!match) {
      continue;
    }
    const target = match[1];
    const trailing = match[2];
    if (!pinnedShaPattern.test(target)) {
      errors.push(`${filename}:${i + 1}: unpinned action reference "${target}"`);
    } else if (!/#\s*v\d+/.test(trailing)) {
      errors.push(`${filename}:${i + 1}: pinned action "${target}" is missing a # vN comment`);
    }

    if (target.startsWith('actions/checkout@')) {
      const startsListItem = line.trimStart().startsWith('- ');
      const baseIndent = line.search(/\S/);
      let hasPersistFalse = false;
      for (let j = i + 1; j < lines.length; j++) {
        const nextLine = lines[j];
        if (nextLine.trim() === '' || nextLine.trim().startsWith('#')) {
          continue;
        }
        const nextIndent = nextLine.search(/\S/);
        if (startsListItem ? nextIndent <= baseIndent : nextIndent < baseIndent || nextLine.trimStart().startsWith('- ')) {
          break;
        }
        if (/^\s*persist-credentials:\s*false\b/.test(nextLine)) {
          hasPersistFalse = true;
          break;
        }
      }
      if (!hasPersistFalse) {
        errors.push(`${filename}:${i + 1}: actions/checkout is missing persist-credentials: false`);
      }
    }
  }

  let inJobs = false;
  let currentJob: string | undefined;
  let currentJobHasTimeout = false;
  let currentJobHasContentsWrite = false;

  const flushJob = () => {
    if (!currentJob) {
      return;
    }
    if (!currentJobHasTimeout) {
      errors.push(`${filename}: job "${currentJob}" is missing timeout-minutes`);
    }
    if (filename === 'release.yml' && currentJob === 'verify-and-pack' && currentJobHasContentsWrite) {
      errors.push(`${filename}: job "verify-and-pack" must not hold contents: write`);
    }
  };

  for (const line of lines) {
    if (/^jobs:\s*$/.test(line)) {
      inJobs = true;
      continue;
    }
    if (!inJobs) {
      continue;
    }
    if (/^\S/.test(line) && !line.startsWith('#')) {
      flushJob();
      currentJob = undefined;
      inJobs = false;
      continue;
    }
    const jobMatch = /^  ([a-zA-Z0-9_-]+):\s*$/.exec(line);
    if (jobMatch) {
      flushJob();
      currentJob = jobMatch[1];
      currentJobHasTimeout = false;
      currentJobHasContentsWrite = false;
      continue;
    }
    if (currentJob) {
      if (/^    timeout-minutes:\s*[1-9]\d*\s*$/.test(line)) {
        currentJobHasTimeout = true;
      }
      if (/^\s+contents:\s*write\b/.test(line)) {
        currentJobHasContentsWrite = true;
      }
    }
  }
  flushJob();

  return errors;
}

describe('verify-release-tag.mjs (HBSP-C1)', () => {
  it('passes against the live repository manifest and CHANGELOG for v0.3.0', async () => {
    const manifest = JSON.parse(await readFile(resolve(REPO_ROOT, 'package.json'), 'utf8'));
    const changelog = await readFile(resolve(REPO_ROOT, 'CHANGELOG.md'), 'utf8');
    expect(verifyReleaseTag({ tag: `v${manifest.version}`, manifest, changelog })).toBe(
      `Release metadata agrees on v${manifest.version}.`,
    );
  });

  it(
    'rejects every invalid tag or incomplete CHANGELOG in isolated subprocess fixtures',
    async () => {
      const cases: Array<{
        name: string;
        tag?: string;
        version?: string;
        changelog?: string;
        expectedError: RegExp;
      }> = [
        {
          name: 'missing tag',
          expectedError: /Pass a release tag or set GITHUB_REF_NAME/i,
        },
        {
          name: 'mismatched tag v0.3.1 vs manifest 0.3.0',
          tag: 'v0.3.1',
          expectedError: /does not match package version 0\.3\.0/i,
        },
        {
          name: 'malformed tag 0.3.0 without v prefix',
          tag: '0.3.0',
          expectedError: /Invalid release tag format/i,
        },
        {
          name: 'undated CHANGELOG heading',
          tag: 'v0.3.0',
          changelog: '# Changelog\n\n## [0.3.0]\n\n[0.3.0]: https://example.com/compare/v0.2.0...v0.3.0\n',
          expectedError: /no dated release heading/i,
        },
        {
          name: 'missing CHANGELOG release heading',
          tag: 'v0.3.0',
          changelog: '# Changelog\n\n## [Unreleased]\n\n[0.3.0]: https://example.com/compare/v0.2.0...v0.3.0\n',
          expectedError: /no dated release heading/i,
        },
        {
          name: 'missing CHANGELOG compare/release link',
          tag: 'v0.3.0',
          changelog: '# Changelog\n\n## [0.3.0] - 2026-08-17\n',
          expectedError: /no release\/compare link/i,
        },
      ];

      const root = await mkdtemp(join(tmpdir(), 'hbsp-release-tag-neg-'));
      try {
        await Promise.all(
          cases.map(async (testCase, i) => {
            const fixtureDir = join(root, `case-${i}`);
            await mkdir(fixtureDir, { recursive: true });
            await writeFile(
              join(fixtureDir, 'package.json'),
              JSON.stringify({ name: 'hand-baked-screenplay-pattern', version: testCase.version ?? '0.3.0' }),
              'utf8',
            );
            await writeFile(
              join(fixtureDir, 'CHANGELOG.md'),
              testCase.changelog ?? VALID_CHANGELOG,
              'utf8',
            );

            const env = { ...process.env };
            delete env.GITHUB_REF_NAME;
            const args = testCase.tag ? [VERIFY_RELEASE_SCRIPT, testCase.tag] : [VERIFY_RELEASE_SCRIPT];
            const result = await runNode(args, { cwd: fixtureDir, env });

            expect(result.status, `case "${testCase.name}" must exit non-zero`).not.toBe(0);
            expect(`${result.stdout}\n${result.stderr}`, `case "${testCase.name}" diagnostic`).toMatch(
              testCase.expectedError,
            );
          }),
        );
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    },
    30_000,
  );
});

describe('validate-packed-artifact.mjs and test-packed-package.mjs (HBSP-C1)', () => {
  const validPackedFiles = [
    { path: 'CHANGELOG.md' },
    { path: 'LICENSE' },
    { path: 'README.md' },
    { path: 'package.json' },
    { path: 'dist/index.d.ts' },
    { path: 'dist/index.js' },
    { path: 'dist/cjs/index.d.ts' },
    { path: 'dist/cjs/index.js' },
    { path: 'dist/cjs/package.json' },
  ];

  const baseManifest = { name: 'hand-baked-screenplay-pattern', version: '0.3.0' };

  it('accepts a clean packed artifact containing only intended runtime/declaration files', () => {
    const result = validatePackedArtifact({
      packed: { id: 'hand-baked-screenplay-pattern@0.3.0', files: validPackedFiles },
      manifest: baseManifest,
      packageName: 'hand-baked-screenplay-pattern',
    });
    expect(result.fileCount).toBe(validPackedFiles.length);
  });

  it.each([
    {
      name: 'unintended top-level file secret.txt',
      files: [...validPackedFiles, { path: 'secret.txt' }],
      error: /unintended files: secret\.txt/i,
    },
    {
      name: 'leaked ESM sample file dist/sample/sampleReport.js',
      files: [...validPackedFiles, { path: 'dist/sample/sampleReport.js' }],
      error: /leaked sample files/i,
    },
    {
      name: 'leaked CJS sample file dist/cjs/sample/sampleReport.js',
      files: [...validPackedFiles, { path: 'dist/cjs/sample/sampleReport.js' }],
      error: /leaked sample files/i,
    },
    {
      name: 'leaked source map dist/index.js.map',
      files: [...validPackedFiles, { path: 'dist/index.js.map' }],
      error: /disallowed map files/i,
    },
    {
      name: 'missing dist/cjs/index.js',
      files: validPackedFiles.filter((file) => file.path !== 'dist/cjs/index.js'),
      error: /missing dist\/cjs\/index\.js/i,
    },
  ])('rejects synthetic packed metadata with $name', ({ files, error }) => {
    expect(() =>
      validatePackedArtifact({
        packed: { id: 'hand-baked-screenplay-pattern@0.3.0', files },
        manifest: baseManifest,
        packageName: 'hand-baked-screenplay-pattern',
      }),
    ).toThrow(error);
  });

  it('rejects non-empty runtime dependencies and mismatched packed.id', () => {
    expect(() =>
      validatePackedArtifact({
        packed: { id: 'hand-baked-screenplay-pattern@0.3.0', files: validPackedFiles },
        manifest: { ...baseManifest, dependencies: { 'left-pad': '1.3.0' } },
        packageName: 'hand-baked-screenplay-pattern',
      }),
    ).toThrow(/zero dependencies/i);

    expect(() =>
      validatePackedArtifact({
        packed: { id: 'wrong-package@0.3.0', files: validPackedFiles },
        manifest: baseManifest,
        packageName: 'hand-baked-screenplay-pattern',
      }),
    ).toThrow(/unexpected package/i);
  });

  it(
    'exits non-zero when test-packed-package.mjs runs against tampered temp packages',
    async () => {
      const root = await mkdtemp(join(tmpdir(), 'hbsp-packed-neg-'));
      try {
        const writeMinimalPackage = async (
          dir: string,
          overrides: { includeCjsIndex: boolean; dependencies?: Record<string, string> },
        ) => {
          await mkdir(join(dir, 'dist', 'cjs'), { recursive: true });
          await writeFile(join(dir, 'README.md'), '# temp\n', 'utf8');
          await writeFile(join(dir, 'CHANGELOG.md'), VALID_CHANGELOG, 'utf8');
          await writeFile(join(dir, 'LICENSE'), 'Apache-2.0\n', 'utf8');
          await writeFile(join(dir, 'dist', 'index.js'), 'export {};\n', 'utf8');
          await writeFile(join(dir, 'dist', 'index.d.ts'), 'export {};\n', 'utf8');
          await writeFile(join(dir, 'dist', 'cjs', 'index.d.ts'), 'export {};\n', 'utf8');
          await writeFile(join(dir, 'dist', 'cjs', 'package.json'), '{"type":"commonjs"}\n', 'utf8');
          if (overrides.includeCjsIndex) {
            await writeFile(join(dir, 'dist', 'cjs', 'index.js'), 'module.exports = {};\n', 'utf8');
          }
          await writeFile(
            join(dir, 'package.json'),
            JSON.stringify(
              {
                name: 'hand-baked-screenplay-pattern',
                version: '0.3.0',
                files: ['dist', '!dist/**/*.map', '!dist/**/sample/**', 'README.md', 'CHANGELOG.md'],
                ...(overrides.dependencies ? { dependencies: overrides.dependencies } : {}),
              },
              null,
              2,
            ),
            'utf8',
          );
        };

        const withRuntimeDep = join(root, 'runtime-dep');
        const missingCjs = join(root, 'missing-cjs');
        await Promise.all([
          writeMinimalPackage(withRuntimeDep, {
            includeCjsIndex: true,
            dependencies: { 'fake-dep': '^1.0.0' },
          }),
          writeMinimalPackage(missingCjs, { includeCjsIndex: false }),
        ]);

        const [depResult, missingResult] = await Promise.all([
          runNode([TEST_PACKED_SCRIPT], { cwd: withRuntimeDep }),
          runNode([TEST_PACKED_SCRIPT], { cwd: missingCjs }),
        ]);

        expect(depResult.status).not.toBe(0);
        expect(`${depResult.stdout}\n${depResult.stderr}`).toMatch(/zero dependencies/i);

        expect(missingResult.status).not.toBe(0);
        expect(`${missingResult.stdout}\n${missingResult.stderr}`).toMatch(/missing dist\/cjs\/index\.js/i);
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    },
    30_000,
  );
});

describe('check-dependency-audit.mjs negative controls', () => {
  it('passes when prod has 0 vulnerabilities and full has only dev-only moderate under default policy', () => {
    const verdict = evaluateAuditReports({
      prodReport: auditJson({}),
      fullReport: auditJson({ moderate: 3 }),
      allowModerate: true,
    });
    expect(verdict.ok).toBe(true);
    expect(verdict.failures).toEqual([]);
    expect(verdict.summaryMarkdown).toContain('Result: **PASS**');
  });

  it('rejects any production vulnerability, any dev High/Critical vulnerability, and moderate under strict mode', () => {
    const prodLow = evaluateAuditReports({
      prodReport: auditJson({ low: 1 }),
      fullReport: auditJson({ low: 1 }),
    });
    expect(prodLow.ok).toBe(false);
    expect(prodLow.failures[0]).toMatch(/Production audit/i);

    const devHigh = evaluateAuditReports({
      prodReport: auditJson({}),
      fullReport: auditJson({ high: 1 }),
    });
    expect(devHigh.ok).toBe(false);
    expect(devHigh.failures[0]).toMatch(/blocking severity counts/i);

    const strictModerate = evaluateAuditReports({
      prodReport: auditJson({}),
      fullReport: auditJson({ moderate: 1 }),
      allowModerate: false,
    });
    expect(strictModerate.ok).toBe(false);
    expect(strictModerate.failures[0]).toMatch(/--strict-moderate/i);

    expect(() => parseAuditReport('', 'Full')).toThrow(/empty/i);
    expect(() => parseAuditReport('{bad json', 'Full')).toThrow(/not valid JSON/i);
    expect(() => parseAuditReport('{"error":{"summary":"registry down"}}', 'Full')).toThrow(
      /registry down/i,
    );
  });

  it(
    'exits non-zero in CLI subprocess on missing report, malformed JSON, prod low, and dev high',
    async () => {
      const root = await mkdtemp(join(tmpdir(), 'hbsp-audit-neg-'));
      try {
        const cleanProdPath = join(root, 'prod-clean.json');
        const prodLowPath = join(root, 'prod-low.json');
        const devHighPath = join(root, 'dev-high.json');
        const malformedPath = join(root, 'malformed.json');

        await Promise.all([
          writeFile(cleanProdPath, JSON.stringify(auditJson({})), 'utf8'),
          writeFile(prodLowPath, JSON.stringify(auditJson({ low: 1 })), 'utf8'),
          writeFile(devHighPath, JSON.stringify(auditJson({ high: 1 })), 'utf8'),
          writeFile(malformedPath, '{not-json', 'utf8'),
        ]);

        const [missingRes, malformedRes, prodLowRes, devHighRes] = await Promise.all([
          runNode([AUDIT_SCRIPT, '--prod-report', join(root, 'missing.json'), '--full-report', cleanProdPath]),
          runNode([AUDIT_SCRIPT, '--prod-report', cleanProdPath, '--full-report', malformedPath]),
          runNode([AUDIT_SCRIPT, '--prod-report', prodLowPath, '--full-report', prodLowPath]),
          runNode([AUDIT_SCRIPT, '--prod-report', cleanProdPath, '--full-report', devHighPath]),
        ]);

        expect(missingRes.status).not.toBe(0);

        expect(malformedRes.status).not.toBe(0);
        expect(malformedRes.stderr).toMatch(/not valid JSON/i);

        expect(prodLowRes.status).not.toBe(0);
        expect(prodLowRes.stderr).toMatch(/Production audit/i);

        expect(devHighRes.status).not.toBe(0);
        expect(devHighRes.stderr).toMatch(/blocking severity counts/i);
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    },
    30_000,
  );
});

describe('workflow governance negative controls', () => {
  it('rejects floating tags, missing persist-credentials: false, missing timeout-minutes, and contents: write on verify-and-pack', () => {
    const floatingTag = [
      'jobs:',
      '  verify:',
      '    timeout-minutes: 15',
      '    steps:',
      '      - uses: actions/checkout@v7',
      '        with:',
      '          persist-credentials: false',
    ].join('\n');
    expect(validateWorkflowGovernance('ci.yml', floatingTag).join('\n')).toMatch(/unpinned action/i);

    const missingPersist = [
      'jobs:',
      '  verify:',
      '    timeout-minutes: 15',
      '    steps:',
      '      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7',
    ].join('\n');
    expect(validateWorkflowGovernance('ci.yml', missingPersist).join('\n')).toMatch(
      /persist-credentials: false/i,
    );

    const missingTimeout = [
      'jobs:',
      '  verify:',
      '    steps:',
      '      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7',
      '        with:',
      '          persist-credentials: false',
    ].join('\n');
    expect(validateWorkflowGovernance('ci.yml', missingTimeout).join('\n')).toMatch(
      /timeout-minutes/i,
    );

    const writeOnVerifyAndPack = [
      'jobs:',
      '  verify-and-pack:',
      '    timeout-minutes: 15',
      '    permissions:',
      '      contents: write',
      '    steps:',
      '      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7',
      '        with:',
      '          persist-credentials: false',
    ].join('\n');
    expect(validateWorkflowGovernance('release.yml', writeOnVerifyAndPack).join('\n')).toMatch(
      /verify-and-pack.*contents: write/i,
    );
  });

  it(
    'passes against all committed GitHub Actions workflows in .github/workflows/',
    async () => {
      const workflowFiles = ['ci.yml', 'dependency-audit.yml', 'pages.yml', 'release.yml'];
      for (const filename of workflowFiles) {
        const content = await readFile(resolve(REPO_ROOT, '.github', 'workflows', filename), 'utf8');
        expect(validateWorkflowGovernance(filename, content), filename).toEqual([]);
      }

      const releaseYaml = await readFile(resolve(REPO_ROOT, '.github', 'workflows', 'release.yml'), 'utf8');
      expect(releaseYaml).toContain('verify-and-pack:');
      expect(releaseYaml).toContain('publish:');
      expect(releaseYaml).toContain(
        "if: startsWith(github.ref, 'refs/tags/v') && github.event_name == 'push' && inputs.dry_run != true",
      );
    },
    15_000,
  );
});
