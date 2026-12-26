---
version: 1
created: 2026-12-23T14:40Z
project: hand-baked-screenplay-pattern
type: walkthrough
language: en-GB
---

# Walkthrough - HBSP-36 XPS-01 Tranche 3 remediation, security, correctness, packaging and CI hardening

## Executive Summary

Executed the owner-approved `HBSP-36 v1` implementation plan (`H-1(a)` through `H-4(a)`, approved
by Gary Brooks on `2026-12-23`) in ordered commits on branch
`maint/hbsp-36-xps-01-tranche-3-remediation` from `main@9d54466`. Every actionable finding from the
Antigravity Gemini 4 v1 code review (`Risks 1-7`) and verdict-script candidate `HBSP-C1` has been
resolved and verified against both positive gates and all seven mandatory failing negative-control
groups, while preserving immutable `v0.3.0` compatibility for downstream consumer
`calculator-screenplay-bdd`. All local verification gates pass at 20 spec files / 165 tests with
`0` production vulnerabilities, `0` Critical, and `0` High advisories.

## 1. Changes Implemented

### Approval Record (Commit 1 - `ff97b2e`)
- [`docs/implementation-plans/2026-12-23_hbsp-36-xps-01-tranche-3-remediation.md`](../implementation-plans/2026-12-23_hbsp-36-xps-01-tranche-3-remediation.md) - Recorded owner approval (`Gary Brooks`, `2026-12-23`, options `H-1(a)`..`H-4(a)`) prior to any code, dependency, or workflow edits.
- [`docs/implementation-plans/_index.md`](../implementation-plans/_index.md) - Updated index status to approved.

### Dev-Toolchain Security & Policy (Commit 2 - `48e65f2`)
- [`package.json`](../../package.json) & [`package-lock.json`](../../package-lock.json) - Upgraded `vitest` and `@vitest/coverage-v8` (`^4.1.12`), `@stryker-mutator/core` and `@stryker-mutator/vitest-runner` (`^10.2.0`), retained `@types/node` `^22.10.0` (`H-4(a)`), kept `"version": "0.3.0"` frozen (`H-2(a)`), and narrowed `overrides` to `typed-rest-client -> qs: "^6.17.2"` (`qs@6.17.2`), clearing all 12 fixable live advisories.
- [`docs/dependency-audit-policy.md`](../dependency-audit-policy.md) - Defined zero-runtime-dependency gate, fail-closed `audit:ci` thresholds, weekly audit workflow, exception schema, 90-day dev-only moderate exception `DAP-001` (`minimatch@10.2.6`, expiry `2027-03-23`), and `qs` override removal trigger.

### Core Runtime, Public API Export & Reporting Fixes (Commit 3 - `6bde201`)
- [`src/util.ts`](../../src/util.ts) & [`spec/util.spec.ts`](../../spec/util.spec.ts) - Hardened `deepEqual` for symmetric `Date`, `RegExp`, structural `Map`/`Set`, non-plain prototypes, and `WeakMap`-guarded circular graphs.
- [`src/screenplay/Actor.ts`](../../src/screenplay/Actor.ts) & [`spec/tasks-and-questions.spec.ts`](../../spec/tasks-and-questions.spec.ts) - Awaited `answerable` before `isQuestionLike` in `Actor.answer`; normalised caught non-`Error` throws in `Actor.attemptsTo` via `Outcome.fromError`.
- [`src/expectations/expectations.ts`](../../src/expectations/expectations.ts) & [`spec/expectations.spec.ts`](../../spec/expectations.spec.ts) - Guarded `includes` with `Array.isArray(actual)` so `undefined`/`null`/non-collections throw `AssertionError` rather than `TypeError`.
- [`src/reporting/index.ts`](../../src/reporting/index.ts) & [`spec/public-api.types.spec.ts`](../../spec/public-api.types.spec.ts) - Exported `RunStatus` from the package root.
- [`src/reporting/ReportModel.ts`](../../src/reporting/ReportModel.ts) & [`spec/report-model.spec.ts`](../../spec/report-model.spec.ts) - Promoted `scene:finishes(Outcome.successful())` to failed when still-open activities are interrupted; standardised on `Outcome.fromError`.
- [`src/sample/sampleReport.ts`](../../src/sample/sampleReport.ts), [`src/reporting/renderHtml.ts`](../../src/reporting/renderHtml.ts), [`src/screenplay/Stage.ts`](../../src/screenplay/Stage.ts), [`spec/render-html.spec.ts`](../../spec/render-html.spec.ts), [`spec/reporting-e2e.spec.ts`](../../spec/reporting-e2e.spec.ts) - Switched sample to `Cast.whereEachActorCan` and `Outcome.fromError`, added accessible button attributes, guarded non-finite timestamps, singularised `1 scene`, and corrected `Stage.theActorInTheSpotlight` JSDoc.
- [`spec/event-extensions.spec.ts`](../../spec/event-extensions.spec.ts), [`spec/html-reporter.spec.ts`](../../spec/html-reporter.spec.ts), [`spec/example.screenplay.spec.ts`](../../spec/example.screenplay.spec.ts) - Fixed strict Vitest v4 mock/body types uncovered when `spec/` typechecking was restored.

### Packaging Hygiene, Verdict Scripts, 43-Export Canary & `HBSP-C1` (Commit 4 - `c7c29c9`)
- [`tsconfig.json`](../../tsconfig.json), [`tsconfig.spec.json`](../../tsconfig.spec.json), [`tsconfig.sample.json`](../../tsconfig.sample.json), [`.gitignore`](../../.gitignore), [`package.json`](../../package.json), [`scripts/clean-dist.mjs`](../../scripts/clean-dist.mjs), [`scripts/generate-sample-report.mjs`](../../scripts/generate-sample-report.mjs) - Isolated `src/sample` to gitignored `dist-sample/`, restored `spec/` coverage in `npm run typecheck`, excluded `dist/**/*.map` and `dist/**/sample/**` from the tarball (`320 -> 181` files), and added `audit:ci` and `build:sample`.
- [`scripts/validate-packed-artifact.mjs`](../../scripts/validate-packed-artifact.mjs), [`scripts/test-packed-package.mjs`](../../scripts/test-packed-package.mjs), [`scripts/verify-release-tag.mjs`](../../scripts/verify-release-tag.mjs), [`scripts/check-dependency-audit.mjs`](../../scripts/check-dependency-audit.mjs) (plus `.d.mts` declarations) - Extracted and hardened fail-closed packaging, release-tag, and npm-audit verdict validators; preserved `esmFixture/package.json` and added `type RunStatus` to ESM/CJS smokes.
- [`spec/public-api.spec.ts`](../../spec/public-api.spec.ts) & [`spec/release-and-package-scripts.spec.ts`](../../spec/release-and-package-scripts.spec.ts) - Guarded all 43 runtime exports and proved all `HBSP-C1`, audit, and workflow-governance negative controls.

### Workflows, Subprocess Hardening & Documentation Reconciliation (Commits `3ca81b0`, `d377892` + HEAD)
- [`.github/workflows/dependency-audit.yml`](../../.github/workflows/dependency-audit.yml), [`.github/workflows/release.yml`](../../.github/workflows/release.yml), [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml), [`.github/workflows/pages.yml`](../../.github/workflows/pages.yml) - Added weekly Monday 06:00 UTC audit workflow, split `release.yml` into read-only `verify-and-pack` and tag-only `publish`, pinned all Actions to live-verified 40-char Node 24 SHAs with `persist-credentials: false` and `timeout-minutes`, and verified all 4 workflows in `spec/release-and-package-scripts.spec.ts` (with async `execFile` + explicit 30s subprocess timeouts in `d377892`).
- [`docs/backlog.md`](../backlog.md), [`CHANGELOG.md`](../../CHANGELOG.md), [`README.md`](../../README.md), [`docs/releasing.md`](../releasing.md), [`docs/README.md`](../README.md), [`docs/implementation-logs/2026-12-23_hbsp-36-xps-01-tranche-3-remediation.md`](../implementation-logs/2026-12-23_hbsp-36-xps-01-tranche-3-remediation.md) - Reconciled backlog to `v22`, populated `[Unreleased]`, aligned README/releasing/docs index, and recorded immutable session log.

## 2. Verification & Test Evidence

### Local Verification Table (Node `v24.18.0`, npm `11.16.0`)

| Command | Quality Gate / Suite | Status | Metrics (Passed/Total) | Duration |
|---|---|---|---|---|
| `npm ci --no-fund` | Clean lockfile install | PASS | 306 packages added / 307 audited | 10m (Windows `F:`) |
| `npm ls --all` | Dependency tree integrity | PASS | Exit `0` | <2s |
| `npm run typecheck` | Strict `tsc -p tsconfig.spec.json` (`src/` + `spec/`) | PASS | 0 errors | ~2s |
| `npm run build` | Dual ESM + CJS build (`dist/`, `dist/cjs/`) | PASS | 0 `sample/` files emitted | ~3s |
| `npm test` | Vitest unit, regression, 43-export canary, `HBSP-C1` | PASS | 20 files / 165 passed (165) | 12.13s |
| `npm run test:package` | Clean-room ESM & CJS runtime + strict `tsc` smokes | PASS | 181 packed files (`0` `.map`, `0` `sample/`, `0` deps), SHA-256 `08020acf...` | ~20s |
| `npm run audit:ci` | Fail-closed policy validator (`check-dependency-audit.mjs`) | PASS | `prod(total=0)`, `full(critical=0, high=0, moderate=3, low=0, info=0)` | ~3s |
| `npm audit --package-lock-only --omit=dev` | Production vulnerability scan | PASS | `found 0 vulnerabilities` (exit `0`) | ~2s |
| `npm audit --package-lock-only --audit-level=high` | High/Critical vulnerability scan | PASS | `0` Critical, `0` High, `3` dev-only Moderate (`DAP-001`, exit `0`) | ~2s |
| `npm run report:sample` (x2) | Isolated `dist-sample/` build + determinism check | PASS | `7009` bytes, byte-identical SHA-256 `2F52DA42...7779D54EA` | ~4s |
| `npm run coverage` | Informational V8 coverage | PASS | 96.52% stmts / 91.80% branch / 97.56% funcs / 96.75% lines | 26.40s |

### Mandatory Failing Negative Controls Proven
1. **`deepEqual` false-positives & cycles (`spec/util.spec.ts`):** All 7 tests failed on `main@9d54466` (including `RangeError: Maximum call stack size exceeded` on circular objects and false `true` on `Date` vs `{}` / `RegExp` / `Map` / `Set`); all 7 pass post-fix.
2. **Async nested `QuestionLike<T>` (`spec/tasks-and-questions.spec.ts`):** Failed pre-fix; unwraps `Promise<QuestionLike<T>>` and async nested questions and propagates rejections post-fix.
3. **`includes` nullish guard (`spec/expectations.spec.ts`):** Threw `TypeError` pre-fix; rejects with `AssertionError` for `undefined`, `null`, and `42` post-fix.
4. **Reporting crash-truth & falsy-throw (`spec/report-model.spec.ts`, `spec/render-html.spec.ts`, `spec/reporting-e2e.spec.ts`):** Failed pre-fix; promotes interrupted-activity scenes to `status: 'failed'` and renders matching non-empty messages for `throw ''` post-fix.
5. **`HBSP-C1` `verify-release-tag.mjs` subprocess controls (`spec/release-and-package-scripts.spec.ts`):** All 6 invalid tag / missing or undated CHANGELOG heading / missing compare-link temp fixtures exit non-zero with clear diagnostics.
6. **`HBSP-C1` `validate-packed-artifact.mjs` & `test-packed-package.mjs` subprocess controls (`spec/release-and-package-scripts.spec.ts`):** All 7 synthetic violations throw; both tampered temp packages (runtime dependency and missing `dist/cjs/index.js`) exit non-zero as subprocesses.
7. **Audit validator & workflow governance controls (`spec/release-and-package-scripts.spec.ts`):** Missing report, malformed JSON, prod `low: 1`, dev `high: 1`, strict moderate, floating `@v7`, missing `persist-credentials: false`, missing `timeout-minutes`, and `contents: write` on `verify-and-pack` all fail as designed.

## 3. Operational State & Invariants

- **Branch:** `maint/hbsp-36-xps-01-tranche-3-remediation` (from `main@9d54466`).
- **Release immutability (`H-2(a)`):** `package.json` remains `"version": "0.3.0"`; no Git tag or GitHub release modified; all changes recorded under `CHANGELOG.md` `## [Unreleased]`.
- **Consumer compatibility:** All 15 Calculator runtime exports and 5 consumed type shapes pass unchanged; `RunStatus` added strictly additively.
- **Hosted CI:** Verified via GitHub Actions on the unmerged draft/review PR (`CI` matrix Node `[20, 22, 24]` + `mutation` lane on Node 24 + `Dependency audit` PR check).

## 4. Recommended Next Actions

1. **Owner review & merge (recommended next step):** Gary Brooks reviews green hosted PR CI and exercises sole merge authority.
2. **Post-merge exact-head `main` verification:** Confirm `CI`, `Pages` (live HTTP 200 sample), `Release` manual dry-run (`verify-and-pack` green with `contents: read`, `publish` skipped), and `Dependency audit` dispatch on `main`.
3. **Portfolio close-out (`XPS-01` D2):** Update `HBSP-36` `Outcome` and `_index.md` to `implemented`, author paired handover `v9`, and refresh `session-notes/manifest.json` in `test-automation-portfolio`.
