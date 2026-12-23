export function verifyReleaseTag(input: {
  tag: string | undefined;
  manifest: { version?: string };
  changelog: string;
}): string;
