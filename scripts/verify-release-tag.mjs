import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SEMVER_TAG_PATTERN = /^v\d+\.\d+\.\d+$/;

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function verifyReleaseTag({ tag, manifest, changelog }) {
  if (!tag || typeof tag !== 'string') {
    throw new Error('Pass a release tag or set GITHUB_REF_NAME.');
  }

  if (!SEMVER_TAG_PATTERN.test(tag)) {
    throw new Error(`Invalid release tag format: ${tag}. Expected vX.Y.Z.`);
  }

  if (!manifest || typeof manifest !== 'object' || typeof manifest.version !== 'string') {
    throw new Error('package.json is missing a valid version string.');
  }

  const expectedTag = `v${manifest.version}`;
  if (tag !== expectedTag) {
    throw new Error(`Release tag ${tag} does not match package version ${manifest.version}.`);
  }

  const normalisedChangelog = String(changelog ?? '').replace(/\r\n/g, '\n');
  const escapedVersion = escapeRegExp(manifest.version);

  const headingPattern = new RegExp(`^## \\[${escapedVersion}\\] - \\d{4}-\\d{2}-\\d{2}$`, 'm');
  if (!headingPattern.test(normalisedChangelog)) {
    throw new Error(
      `CHANGELOG.md has no dated release heading (## [${manifest.version}] - YYYY-MM-DD).`,
    );
  }

  const linkPattern = new RegExp(`^\\[${escapedVersion}\\]: https://\\S+$`, 'm');
  if (!linkPattern.test(normalisedChangelog)) {
    throw new Error(
      `CHANGELOG.md has no release/compare link ([${manifest.version}]: https://...) for ${manifest.version}.`,
    );
  }

  return `Release metadata agrees on ${tag}.`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const manifest = JSON.parse(await readFile(resolve('package.json'), 'utf8'));
  const changelog = await readFile(resolve('CHANGELOG.md'), 'utf8');
  const tag = process.env.GITHUB_REF_NAME ?? process.argv[2];
  const message = verifyReleaseTag({ tag, manifest, changelog });
  console.log(message);
}
