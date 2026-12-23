export const INTENDED_TOP_LEVEL_FILES: ReadonlySet<string>;
export const REQUIRED_PACKED_FILES: readonly string[];

export interface PackedFileEntry {
  path: string;
}

export interface PackedArtifactMetadata {
  id?: string;
  filename?: string;
  files?: readonly PackedFileEntry[];
}

export interface PackageManifestLike {
  name?: string;
  version?: string;
  dependencies?: Record<string, string>;
}

export function validatePackedArtifact(input: {
  packed: PackedArtifactMetadata;
  manifest: PackageManifestLike;
  packageName: string;
}): { fileCount: number; paths: string[] };
