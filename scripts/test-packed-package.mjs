import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validatePackedArtifact } from './validate-packed-artifact.mjs';

const packageName = 'hand-baked-screenplay-pattern';
const workspace = resolve('.');
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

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
  throw new Error('Run the package smoke through npm run test:package.');
}

const npmCli = resolveNpmCli();

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: workspace,
    encoding: 'utf8',
    ...options,
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error(
      [
        `${command} ${args.join(' ')} failed with exit code ${result.status}.`,
        result.stdout,
        result.stderr,
      ]
        .filter(Boolean)
        .join('\n'),
    );
  }

  return result.stdout.trim();
}

function runNpm(args, options = {}) {
  return run(process.execPath, [npmCli, ...args], options);
}

async function writeJson(path, value) {
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

async function installPackedArtifact(fixtureDirectory, tarball, extraManifestFields = {}) {
  await mkdir(fixtureDirectory, { recursive: true });
  await writeJson(join(fixtureDirectory, 'package.json'), {
    private: true,
    version: '0.0.0',
    ...extraManifestFields,
  });

  runNpm(
    [
      'install',
      '--ignore-scripts',
      '--no-audit',
      '--no-fund',
      '--package-lock=false',
      tarball,
    ],
    { cwd: fixtureDirectory },
  );
}

async function runTypeSmoke(fixtureDirectory, sourceFile) {
  const typescript = resolve(repoRoot, 'node_modules', 'typescript', 'bin', 'tsc');
  run(
    process.execPath,
    [
      typescript,
      '--noEmit',
      '--strict',
      '--target',
      'ES2022',
      '--module',
      'NodeNext',
      '--moduleResolution',
      'NodeNext',
      '--skipLibCheck',
      sourceFile,
    ],
    { cwd: fixtureDirectory },
  );
}

const temporaryRoot = await mkdtemp(join(tmpdir(), 'hbsp-package-smoke-'));

try {
  const manifest = JSON.parse(await readFile(join(workspace, 'package.json'), 'utf8'));
  const packDirectory = join(temporaryRoot, 'pack');
  await mkdir(packDirectory);

  const packOutput = runNpm([
    'pack',
    '--ignore-scripts',
    '--json',
    '--pack-destination',
    packDirectory,
  ]);
  const [packed] = JSON.parse(packOutput);
  const tarball = join(packDirectory, packed.filename);

  validatePackedArtifact({ packed, manifest, packageName });

  const esmFixture = join(temporaryRoot, 'esm-consumer');
  await installPackedArtifact(esmFixture, tarball, { type: 'module' });
  const esmManifest = JSON.parse(await readFile(join(esmFixture, 'package.json'), 'utf8'));
  if (esmManifest.type !== 'module' || !esmManifest.dependencies?.[packageName]) {
    throw new Error('ESM fixture package.json lost type:module or installed dependency.');
  }
  await writeFile(
    join(esmFixture, 'runtime.mjs'),
    `import { AbilityToken, Cast, Question, Stage, providerConformanceCases } from '${packageName}';

const Memory = AbilityToken.named('Memory');
const stage = new Stage(Cast.whereEveryoneCan(Memory.bind({ answer: 42 })));
const actor = stage.actor('Ada');
const answer = await actor.answer(Question.about('the answer', candidate => candidate.abilityTo(Memory).answer));

if (answer !== 42 || providerConformanceCases.length === 0) {
  throw new Error('ESM package-root exports did not behave as expected.');
}
`,
    'utf8',
  );
  run(process.execPath, ['runtime.mjs'], { cwd: esmFixture });
  await writeFile(
    join(esmFixture, 'types.mts'),
    `import {
  AbilityToken,
  Cast,
  Question,
  Stage,
  type Actor,
  type ConformanceProvider,
  type QuestionLike,
  type RunStatus,
} from '${packageName}';

type Memory = { answer: number };
const MemoryToken = AbilityToken.named<Memory>('Memory');
const stage = new Stage(Cast.whereEveryoneCan(MemoryToken.bind({ answer: 42 })));
const actor: Actor = stage.actor('Ada');
const question: QuestionLike<number> = Question.about('the answer', candidate => candidate.abilityTo(MemoryToken).answer);
const answer: Promise<number> = actor.answer(question);
const provider: ConformanceProvider | undefined = undefined;
const status: RunStatus = 'passed';
void [answer, provider, status];
`,
    'utf8',
  );
  await runTypeSmoke(esmFixture, 'types.mts');

  const commonJsFixture = join(temporaryRoot, 'commonjs-consumer');
  await installPackedArtifact(commonJsFixture, tarball);
  await writeFile(
    join(commonJsFixture, 'runtime.cjs'),
    `const { AbilityToken, Cast, Question, Stage, providerConformanceCases } = require('${packageName}');

(async () => {
  const Memory = AbilityToken.named('Memory');
  const stage = new Stage(Cast.whereEveryoneCan(Memory.bind({ answer: 42 })));
  const actor = stage.actor('Ada');
  const answer = await actor.answer(Question.about('the answer', candidate => candidate.abilityTo(Memory).answer));

  if (answer !== 42 || providerConformanceCases.length === 0) {
    throw new Error('CommonJS package-root exports did not behave as expected.');
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
`,
    'utf8',
  );
  run(process.execPath, ['runtime.cjs'], { cwd: commonJsFixture });
  await writeFile(
    join(commonJsFixture, 'types.cts'),
    `import HBSP = require('${packageName}');

type Memory = { answer: number };
const MemoryToken = HBSP.AbilityToken.named<Memory>('Memory');
const stage = new HBSP.Stage(HBSP.Cast.whereEveryoneCan(MemoryToken.bind({ answer: 42 })));
const actor: HBSP.Actor = stage.actor('Ada');
const question: HBSP.QuestionLike<number> = HBSP.Question.about('the answer', candidate => candidate.abilityTo(MemoryToken).answer);
const answer: Promise<number> = actor.answer(question);
const provider: HBSP.ConformanceProvider | undefined = undefined;
const status: HBSP.RunStatus = 'passed';
void [answer, provider, status];
`,
    'utf8',
  );
  await runTypeSmoke(commonJsFixture, 'types.cts');

  const checksum = createHash('sha256').update(await readFile(tarball)).digest('hex');
  console.log(`Packed ${basename(tarball)} (${packed.files.length} intended files).`);
  console.log(`SHA-256 ${checksum}`);
  console.log('Clean-room ESM and CommonJS runtime/type smokes passed.');
} finally {
  await rm(temporaryRoot, { recursive: true, force: true });
}
