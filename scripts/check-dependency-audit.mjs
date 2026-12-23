import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SEVERITIES = ['info', 'low', 'moderate', 'high', 'critical'];

function resolveNpmCli() {
  if (process.env.npm_execpath && process.env.npm_execpath.endsWith('.js')) {
    return process.env.npm_execpath;
  }
  const candidates = [
    resolve(dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js'),
    resolve(dirname(process.execPath), '..', 'lib', 'node_modules', 'npm', 'bin', 'npm-cli.js'),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error('Could not locate npm-cli.js for audit execution.');
}

function extractCounts(report, label) {
  if (!report || typeof report !== 'object' || Array.isArray(report)) {
    throw new Error(`${label} audit report must be a JSON object.`);
  }
  if ('error' in report && report.error) {
    const summary =
      typeof report.error === 'object' && report.error !== null && 'summary' in report.error
        ? String(report.error.summary)
        : String(report.error);
    throw new Error(`${label} audit report returned an npm error: ${summary}`);
  }
  const vulnerabilities = report.metadata?.vulnerabilities;
  if (!vulnerabilities || typeof vulnerabilities !== 'object') {
    throw new Error(`${label} audit report is missing metadata.vulnerabilities.`);
  }

  const counts = {};
  let total = 0;
  for (const severity of SEVERITIES) {
    const value = vulnerabilities[severity];
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
      throw new Error(
        `${label} audit report has an invalid metadata.vulnerabilities.${severity} count.`,
      );
    }
    counts[severity] = value;
    total += value;
  }
  return { ...counts, total };
}

export function parseAuditReport(raw, label) {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    throw new Error(`${label} audit report is empty.`);
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error(
      `${label} audit report is not valid JSON: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  extractCounts(parsed, label);
  return parsed;
}

export function formatSummaryMarkdown({ prod, full, ok, failures, allowModerate }) {
  const mode = allowModerate
    ? '0 production (any severity); 0 Critical/High dev-toolchain (dated policy exceptions required for dev-only moderate)'
    : '0 production (any severity); 0 Critical/High/Moderate dev-toolchain (--strict-moderate)';

  const lines = [
    '## Dependency audit summary',
    '',
    `Policy: ${mode}`,
    `Result: **${ok ? 'PASS' : 'FAIL'}**`,
    '',
    '| Surface | Critical | High | Moderate | Low | Info | Total |',
    '|---|---:|---:|---:|---:|---:|---:|',
    `| Production (\`--omit=dev\`) | ${prod.critical} | ${prod.high} | ${prod.moderate} | ${prod.low} | ${prod.info} | ${prod.total} |`,
    `| Full lockfile (incl. dev) | ${full.critical} | ${full.high} | ${full.moderate} | ${full.low} | ${full.info} | ${full.total} |`,
    '',
  ];

  if (failures.length > 0) {
    lines.push('### Gate failures', '');
    for (const failure of failures) {
      lines.push(`- ${failure}`);
    }
    lines.push('');
  }

  return `${lines.join('\n')}`;
}

export function evaluateAuditReports({ prodReport, fullReport, allowModerate = true }) {
  const prod = extractCounts(prodReport, 'Production');
  const full = extractCounts(fullReport, 'Full');
  const failures = [];

  if (prod.total > 0) {
    failures.push(
      `Production audit (--omit=dev) reported ${prod.total} vulnerability(ies): critical=${prod.critical}, high=${prod.high}, moderate=${prod.moderate}, low=${prod.low}, info=${prod.info}.`,
    );
  }

  if (full.critical > 0 || full.high > 0) {
    failures.push(
      `Full lockfile audit reported blocking severity counts: critical=${full.critical}, high=${full.high}.`,
    );
  }

  if (!allowModerate && full.moderate > 0) {
    failures.push(
      `Full lockfile audit reported ${full.moderate} moderate vulnerability(ies) under --strict-moderate.`,
    );
  }

  const ok = failures.length === 0;
  const summaryMarkdown = formatSummaryMarkdown({ prod, full, ok, failures, allowModerate });
  return { ok, failures, prod, full, summaryMarkdown };
}

function runNpmAuditJson(args, cwd) {
  const npmCli = resolveNpmCli();
  const result = spawnSync(process.execPath, [npmCli, ...args], {
    cwd,
    encoding: 'utf8',
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0 && result.status !== 1) {
    throw new Error(
      [
        `npm ${args.join(' ')} exited unexpectedly with code ${result.status}.`,
        result.stderr,
      ]
        .filter(Boolean)
        .join('\n'),
    );
  }

  return result.stdout;
}

function parseCliArgs(argv) {
  const parsed = {
    run: false,
    allowModerate: true,
    prodReportPath: undefined,
    fullReportPath: undefined,
    summaryPath: undefined,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--run') {
      parsed.run = true;
    } else if (arg === '--strict-moderate') {
      parsed.allowModerate = false;
    } else if (arg === '--prod-report') {
      parsed.prodReportPath = argv[++i];
    } else if (arg === '--full-report') {
      parsed.fullReportPath = argv[++i];
    } else if (arg === '--summary') {
      parsed.summaryPath = argv[++i];
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  if (!parsed.run && (!parsed.prodReportPath || !parsed.fullReportPath)) {
    throw new Error('Pass --run or both --prod-report <path> and --full-report <path>.');
  }

  return parsed;
}

export async function runAuditCli(argv = process.argv.slice(2), cwd = process.cwd()) {
  const options = parseCliArgs(argv);

  let prodRaw;
  let fullRaw;
  if (options.run) {
    prodRaw = runNpmAuditJson(['audit', '--package-lock-only', '--omit=dev', '--json'], cwd);
    fullRaw = runNpmAuditJson(['audit', '--package-lock-only', '--json'], cwd);
  } else {
    prodRaw = await readFile(resolve(cwd, options.prodReportPath), 'utf8');
    fullRaw = await readFile(resolve(cwd, options.fullReportPath), 'utf8');
  }

  const prodReport = parseAuditReport(prodRaw, 'Production');
  const fullReport = parseAuditReport(fullRaw, 'Full');
  const verdict = evaluateAuditReports({
    prodReport,
    fullReport,
    allowModerate: options.allowModerate,
  });

  if (options.summaryPath) {
    const targetPath = resolve(cwd, options.summaryPath);
    await mkdir(dirname(targetPath), { recursive: true });
    await writeFile(targetPath, verdict.summaryMarkdown, 'utf8');
  }

  return verdict;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  try {
    const verdict = await runAuditCli();
    console.log(
      `Dependency audit ${verdict.ok ? 'passed' : 'failed'}: ` +
        `prod(total=${verdict.prod.total}), ` +
        `full(critical=${verdict.full.critical}, high=${verdict.full.high}, moderate=${verdict.full.moderate}, low=${verdict.full.low}, info=${verdict.full.info}).`,
    );
    if (!verdict.ok) {
      for (const failure of verdict.failures) {
        console.error(`ERROR: ${failure}`);
      }
      process.exitCode = 1;
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
