---
version: 1
created: 2026-12-23T14:15Z
updated: 2026-12-23T14:15Z
project: hand-baked-screenplay-pattern
type: policy
language: en-GB
---

# Dependency audit policy

This document defines the dependency security gates, weekly audit cadence,
override hygiene, and time-boxed exception rules for
`hand-baked-screenplay-pattern`.

## Runtime dependency boundary

`hand-baked-screenplay-pattern` has **zero runtime dependencies** (`package.json`
declares no `dependencies` block, enforced by `npm run test:package` and
`scripts/validate-packed-artifact.mjs`). All packages in `package-lock.json`
belong strictly to the development, test, coverage, and mutation-testing
toolchain (`devDependencies`).

## Gate thresholds

Every lockfile change and scheduled audit run evaluates two `npm audit` reports
from the committed `package-lock.json` via `npm run audit:ci`
(`scripts/check-dependency-audit.mjs`):

| Audit surface | Command | Blocking threshold | Fail-closed rule |
|---|---|---|---|
| Production / runtime (`--omit=dev`) | `npm audit --package-lock-only --omit=dev --json` | **0 vulnerabilities** of any severity (`info`, `low`, `moderate`, `high`, `critical`) | Fails closed on missing, empty, or malformed JSON reports or any non-zero count |
| Full lockfile (including `devDependencies`) | `npm audit --package-lock-only --json` | **0 Critical** and **0 High** vulnerabilities | Fails closed on missing, empty, or malformed JSON reports or any `high + critical > 0` (and `moderate > 0` when `--strict-moderate` is passed) |

Moderate or low dev-only advisories that have a compatible patch within the
declared major version must be cleared promptly rather than deferred. An
unfixable dev-only moderate or low advisory may remain only when recorded in
[Active policy exceptions](#active-policy-exceptions) below with an explicit
owner approval, review date (maximum 90 days), and upstream removal trigger.

## Automated audit cadence

  - **Pull-request and push gate:** `.github/workflows/ci.yml` executes
    `npm run audit:ci` on the Node 24 verification job.
  - **Weekly scheduled audit:** `.github/workflows/dependency-audit.yml` runs
    every Monday at `06:00 UTC` (plus `workflow_dispatch` and path-filtered
    `pull_request` triggers on manifest, lockfile, script, policy, or workflow
    edits). It executes with read-only permissions (`contents: read`), captures
    both JSON reports, validates them fail-closed with
    `scripts/check-dependency-audit.mjs`, writes a Markdown summary to
    `$GITHUB_STEP_SUMMARY`, and uploads `reports/audit/` for 7 days.

## Exception schema

Every active dev-only policy exception must record all of the following fields:

  - **ID:** stable identifier (`DAP-NNN`).
  - **Package & resolved version:** affected package and version in `package-lock.json`.
  - **Advisories & severity:** GHSA identifiers and severity level.
  - **Dependency chain:** direct devDependency pulling the package in.
  - **Scope & exposure:** why production artefacts are unaffected and why dev/CI exposure is bounded.
  - **Approval:** approving owner identity and UTC date.
  - **Review / expiry date:** maximum 90 days from approval; must be re-evaluated before expiry.
  - **Removal trigger:** exact upstream release condition that retires the exception.

## Active policy exceptions

### DAP-001: Dev-only moderate `minimatch` via `@stryker-mutator/core`

  - **Package & resolved version:** `minimatch@10.2.6` (vulnerable range `7.0.0 - 11.0.7`).
  - **Advisories & severity:** `GHSA-g3hv-75wg-m249` (globparts amplification DoS) and `GHSA-c859-jr93-m5j4` (`minimatch.escape()` mismatch) - **Moderate**.
  - **Dependency chain:** `@stryker-mutator/core@10.2.0` (`"minimatch": "~10.2.4"`) and `@stryker-mutator/vitest-runner@10.2.0`.
  - **Scope & exposure:** Dev-only mutation-testing lane; `npm audit --package-lock-only --omit=dev` reports **0 vulnerabilities**, and neither Stryker nor `minimatch` is packaged in the release tarball. Stryker evaluates only static repository-owned glob patterns from `stryker.config.json`, never untrusted external input.
  - **Why not overridden across majors:** Upstream `@stryker-mutator/core@10.2.0` pins `"minimatch": "~10.2.4"`, whereas the fix requires cross-major `minimatch >= 11.0.8`. Forcing an unsupported cross-major override inside Stryker was explicitly rejected under owner decision `H-1(a)` in `HBSP-36 v1`.
  - **Approval:** Approved by **Gary Brooks** on `2026-12-23` (`HBSP-36 v1`, Decision `H-1(a)`).
  - **Review / expiry date:** `2027-03-23` (90 days from approval).
  - **Removal trigger:** Upgrade `@stryker-mutator/core` and `@stryker-mutator/vitest-runner`, regenerate `package-lock.json`, confirm `0` total vulnerabilities, and retire `DAP-001` as soon as upstream Stryker adopts `minimatch >= 11.0.8` (or a patched `10.x` release).

## Active manifest overrides

Any `overrides` entry in `package.json` must be narrowly scoped to the
offending parent package and carry a removal trigger:

  - **`overrides["typed-rest-client"].qs: "^6.17.2"`**
    - **Why present:** `@stryker-mutator/core@10.2.0` depends transitively on `typed-rest-client@2.3.1`, which pins `"qs": "6.15.1"` (vulnerable to `GHSA-q8mj-m7cp-5q26`, `GHSA-x5fp-wj9c-mxmx`, `GHSA-4mjr-xmp4-gh2g`, and `GHSA-6pq8-jhm2-2vcw`). This narrowed parent-scoped override replaces the earlier unscoped `"qs": "^6.16.0"` override from `HBSP-34` and resolves patched `qs >= 6.17.2`.
    - **Removal trigger:** Remove the `"overrides"` block from `package.json` once `npm explain qs` shows `typed-rest-client` (or `@stryker-mutator/core`) natively resolves `qs >= 6.17.2` with zero advisories.
