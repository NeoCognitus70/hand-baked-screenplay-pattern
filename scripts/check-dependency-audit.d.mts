export interface AuditSeverityCounts {
  info: number;
  low: number;
  moderate: number;
  high: number;
  critical: number;
  total: number;
}

export interface AuditVerdict {
  ok: boolean;
  failures: string[];
  prod: AuditSeverityCounts;
  full: AuditSeverityCounts;
  summaryMarkdown: string;
}

export function parseAuditReport(raw: string, label: string): Record<string, unknown>;
export function formatSummaryMarkdown(input: {
  prod: AuditSeverityCounts;
  full: AuditSeverityCounts;
  ok: boolean;
  failures: string[];
  allowModerate: boolean;
}): string;
export function evaluateAuditReports(input: {
  prodReport: unknown;
  fullReport: unknown;
  allowModerate?: boolean;
}): AuditVerdict;
export function runAuditCli(argv?: string[], cwd?: string): Promise<AuditVerdict>;
