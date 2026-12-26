export const INTENDED_TOP_LEVEL_FILES = new Set([
  'CHANGELOG.md',
  'LICENSE',
  'README.md',
  'package.json',
]);

export const REQUIRED_PACKED_FILES = [
  'CHANGELOG.md',
  'LICENSE',
  'README.md',
  'package.json',
  'dist/index.d.ts',
  'dist/index.js',
  'dist/cjs/index.d.ts',
  'dist/cjs/index.js',
  'dist/cjs/package.json',
];

const SAMPLE_PATH_PATTERN = /^dist\/(?:.*\/)?sample(?:\/|$)/;

/**
 * Validates the `npm pack --json` entry and package manifest for the published
 * artifact. Fails closed on missing files, unexpected files, leaked sample
 * modules, source/declaration maps, package ID mismatches, or runtime
 * dependencies.
 */
export function validatePackedArtifact({ packed, manifest, packageName }) {
  if (!packed || typeof packed !== 'object') {
    throw new Error('Packed artifact metadata is missing.');
  }

  if (!manifest || typeof manifest !== 'object' || typeof manifest.version !== 'string') {
    throw new Error('Package manifest is missing a valid version.');
  }

  if (manifest.dependencies && Object.keys(manifest.dependencies).length > 0) {
    throw new Error('The runtime package must retain zero dependencies.');
  }

  if (packed.id !== `${packageName}@${manifest.version}`) {
    throw new Error(`Packed unexpected package: ${packed.id}`);
  }

  if (!Array.isArray(packed.files) || packed.files.length === 0) {
    throw new Error('Packed artifact contains no files.');
  }

  const paths = packed.files.map((entry) => entry?.path).filter((path) => typeof path === 'string');
  if (paths.length !== packed.files.length) {
    throw new Error('Packed artifact metadata contains an invalid file entry.');
  }

  const leakedSampleFiles = paths.filter((path) => SAMPLE_PATH_PATTERN.test(path));
  if (leakedSampleFiles.length > 0) {
    throw new Error(`Packed leaked sample files: ${leakedSampleFiles.join(', ')}`);
  }

  const mapFiles = paths.filter((path) => path.endsWith('.map'));
  if (mapFiles.length > 0) {
    throw new Error(`Packed disallowed map files: ${mapFiles.join(', ')}`);
  }

  const unexpectedFiles = paths.filter(
    (path) => !path.startsWith('dist/') && !INTENDED_TOP_LEVEL_FILES.has(path),
  );
  if (unexpectedFiles.length > 0) {
    throw new Error(`Packed unintended files: ${unexpectedFiles.join(', ')}`);
  }

  const packedPaths = new Set(paths);
  for (const requiredPath of REQUIRED_PACKED_FILES) {
    if (!packedPaths.has(requiredPath)) {
      throw new Error(`Packed artifact is missing ${requiredPath}.`);
    }
  }

  return { fileCount: paths.length, paths };
}
