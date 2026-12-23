import { rm } from 'node:fs/promises';
import { basename, resolve } from 'node:path';

for (const directoryName of ['dist', 'dist-sample']) {
  const targetDirectory = resolve(directoryName);
  if (basename(targetDirectory) !== directoryName) {
    throw new Error(`Refusing to clean unexpected path: ${targetDirectory}`);
  }
  await rm(targetDirectory, { recursive: true, force: true });
}
