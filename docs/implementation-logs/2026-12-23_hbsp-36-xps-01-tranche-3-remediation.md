# HBSP-36 - XPS-01 Tranche 3 remediation, dev-toolchain security, core correctness, packaging and CI hardening - 2026-12-23

## Session Summary

Implemented the owner-approved Tranche 3 child implementation plan `HBSP-36 v1` (decisions `H-1(a)`,
`H-2(a)`, `H-3(a)`, `H-4(a)` approved by Gary Brooks on `2026-12-23`) on branch
`maint/hbsp-36-xps-01-tranche-3-remediation` cut from `main@9d54466`. The session resolved all seven
verified findings (`Risks 1-7`) from the Antigravity Gemini 4 v1 code review (PR #62), cleared all
12 fixable live dev-toolchain `npm audit` advisories (`0` production / `0` Critical / `0` High),
delivered weekly scheduled dependency-audit automation (`XPS-01` D6), closed verdict-script candidate
`HBSP-C1`, excluded non-public sample fixtures and `.map` files from the packed tarball, and split
and SHA-pinned all GitHub Actions workflows while preserving immutable `v0.3.0` compatibility. All
local verification gates (`npm ci`, `npm ls --all`, `npm run verify`, `npm run audit:ci`,
`npm run report:sample`, `npm run coverage`) pass cleanly at 20 spec files / 165 tests.

---

## Objectives

1. [DONE] Commit owner approval record for `HBSP-36 v1` and `docs/implementation-plans/_index.md` first as Commit 1 (`ff97b2e`).
2. [DONE] Refresh dev-toolchain dependencies and `package-lock.json` in an isolated commit (`48e65f2`), clearing all 12 fixable advisories and recording dated 90-day dev-only moderate policy exception `DAP-001` in `docs/dependency-audit-policy.md`.
3. [DONE] Fix core runtime, export, reporting, and sample defects (`deepEqual`, `Actor.answer`, `Actor.attemptsTo`, `includes`, `RunStatus`, `ReportModel`, `sampleReport`, `renderHtml`, `Stage`) with failing-first regression specs (`6bde201`).
4. [DONE] Isolate sample builds (`tsconfig.sample.json` -> `dist-sample/`), exclude `*.map` and `sample/` from the tarball (`320 -> 181` files), fix `tsconfig.spec.json` `"exclude"` inheritance, harden `verify-release-tag.mjs` and `test-packed-package.mjs` / `validate-packed-artifact.mjs`, add fail-closed `check-dependency-audit.mjs`, expand `spec/public-api.spec.ts` to 43 exports, and close `HBSP-C1` with failing negative controls (`c7c29c9`).
5. [DONE] Add weekly `.github/workflows/dependency-audit.yml`, split `.github/workflows/release.yml` into read-only `verify-and-pack` and tag-only `publish`, pin all 4 workflows to live-verified 40-char Node 24 Action SHAs with `persist-credentials: false` and `timeout-minutes`, and verify live workflows under governance tests (`3ca81b0`).
6. [DONE] Reconcile `docs/backlog.md` (v22), `CHANGELOG.md`, `README.md`, `docs/releasing.md`, `docs/README.md`, and record this implementation log and batch walkthrough.

---

## Test Results

| Stack | Suite / Gate | Before (`main@9d54466`) | After (`HBSP-36`) | Status |
|---|---|---|---|---|
| TypeScript (`tsc`) | `npm run typecheck` (`tsconfig.spec.json`) | Checked `src/` only (inherited `spec` exclude) | Checks `src/` + all 20 `spec/` files, 0 errors | PASS |
| Build (ESM + CJS) | `npm run build` | Emitted `src/sample/` into `dist/` | Clean `dist/` + `dist/cjs/` (0 `sample/` files) | PASS |
| Vitest unit & negative controls | `npm test` | 18 files / 128 tests (15 new regression tests failed pre-fix) | 20 files / 165 tests (12.13s) | PASS |
| Clean-room package smoke | `npm run test:package` | 320 packed files (7 `sample/`, 135 `.map`), overwrote `esmFixture/package.json` | 181 packed files (`0` `sample/`, `0` `.map`, `0` runtime deps, SHA-256 `08020acf...`), ESM+CJS runtime & strict `tsc` incl. `RunStatus` | PASS |
| Dependency audit (`--omit=dev`) | `npm audit --package-lock-only --omit=dev` | 0 vulnerabilities | 0 vulnerabilities (exit 0) | PASS |
| Dependency audit (full) | `npm audit --package-lock-only` / `npm run audit:ci` | 15 advisories (2 Critical, 3 High, 10 Moderate) | 0 Critical, 0 High, 3 dev-only Moderate (`DAP-001`); `audit:ci` exit 0 | PASS |
| Sample report | `npm run report:sample` | Built via `dist/sample/` | Built via `dist-sample/`, `7009` bytes, byte-identical SHA-256 `2F52DA428989FD31B5400BDE803CC55868E9EB6CE720F2D17B2242B7779D54EA` | PASS |
| Coverage (informational) | `npm run coverage` | 95.99% stmts / 88.57% branch (2026-09-03) | 96.52% stmts / 91.80% branch / 97.56% funcs / 96.75% lines (26.40s) | PASS |

---

## Changes Implemented

### Commit 1 (`ff97b2e`) - Owner approval record

**Files changed:**
- `docs/implementation-plans/2026-12-23_hbsp-36-xps-01-tranche-3-remediation.md` - recorded `status: approved`, `approved: 2026-12-23`, `approved-by: Gary Brooks`, and owner answers `H-1(a)` through `H-4(a)`.
- `docs/implementation-plans/_index.md` - recorded approval before any implementation edit.

### Commit 2 (`48e65f2`) - Isolated dev-toolchain refresh and audit policy

**Files changed:**
- `package.json`, `package-lock.json` - bumped `vitest` and `@vitest/coverage-v8` to `^4.1.12`, bumped `@stryker-mutator/core` and `@stryker-mutator/vitest-runner` to `^10.2.0`, retained `@types/node` `^22.10.0` (`H-4(a)`), preserved `"version": "0.3.0"` (`H-2(a)`), and narrowed `"overrides"` to `{"typed-rest-client": {"qs": "^6.17.2"}}` (resolving `qs@6.17.2`).
- `docs/dependency-audit-policy.md` - codified zero-runtime-dependency boundary, fail-closed gate rules, weekly audit cadence, exception schema, active 90-day dev-only exception `DAP-001` (`minimatch@10.2.6`, review/expiry `2027-03-23`), and `qs` override removal trigger.

### Commit 3 (`6bde201`) - Core runtime, export, reporting, and sample fixes

**Files changed:**
- `src/util.ts` - hardened `deepEqual` with symmetric `Date` (`Object.is(a.getTime(), b.getTime())`), `RegExp` (`source`/`flags`), structural `Map` and `Set`, non-plain prototype checks, and `WeakMap` cycle tracking.
- `src/screenplay/Actor.ts` - awaited `answerable` before `isQuestionLike` in `Actor.answer` to unwrap `Promise<QuestionLike<T>>` and async nested questions; normalised caught throws in `Actor.attemptsTo` via `Outcome.fromError`.
- `src/expectations/expectations.ts` - guarded `includes` with `Array.isArray(actual)` so nullish or non-collection values raise `AssertionError` instead of `TypeError`.
- `src/reporting/index.ts` - exported `RunStatus` at the package root.
- `src/reporting/ReportModel.ts` - returned a boolean from `interruptOpenActivities`, promoted `scene:finishes(Outcome.successful())` to failed when open activities were interrupted, and switched error wrapping to `Outcome.fromError`.
- `src/sample/sampleReport.ts` - switched to `Cast.whereEachActorCan(() => [ManageData.usingAnEmptyStore()])` and `Outcome.fromError(error)`.
- `src/reporting/renderHtml.ts` - added `type="button"` and `aria-label="Toggle scene details"`, guarded `Number.isFinite(ms)` in `formatTimestamp`, and singularised `1 scene`.
- `src/screenplay/Stage.ts` - corrected `theActorInTheSpotlight` JSDoc.
- `spec/util.spec.ts`, `spec/expectations.spec.ts`, `spec/tasks-and-questions.spec.ts`, `spec/report-model.spec.ts`, `spec/render-html.spec.ts`, `spec/reporting-e2e.spec.ts`, `spec/public-api.types.spec.ts`, `spec/event-extensions.spec.ts`, `spec/html-reporter.spec.ts`, `spec/example.screenplay.spec.ts` - added failing-first regression specs (all 15 failed before fixes and passed after) and updated Vitest v4 `vi.fn<ReportWriter>()` / `LastResponse.body<...>()` types uncovered once `tsconfig.spec.json` typechecked `spec/`.

### Commit 4 (`c7c29c9`) - Tarball hygiene, verdict scripts, 43-export canary, and `HBSP-C1` negative controls

**Files changed:**
- `tsconfig.json`, `tsconfig.spec.json`, `tsconfig.sample.json`, `.gitignore`, `package.json`, `scripts/clean-dist.mjs`, `scripts/generate-sample-report.mjs` - separated `src/sample` compilation into gitignored `dist-sample/`, fixed `tsconfig.spec.json` `"exclude"` inheritance so `spec/` is genuinely typechecked, added `!dist/**/*.map` and `!dist/**/sample/**` tarball exclusions (`320 -> 181` files), and added `audit:ci` and `build:sample` scripts.
- `scripts/validate-packed-artifact.mjs` (+ `.d.mts`) and `scripts/test-packed-package.mjs` - extracted fail-closed packed-artifact validation, passed `{ type: 'module' }` into `installPackedArtifact` prior to `npm install` (preserving installed dependency entries), and added `type RunStatus` checks to ESM (`types.mts`) and CJS (`types.cts`) smokes.
- `scripts/verify-release-tag.mjs` (+ `.d.mts`) - exported `verifyReleaseTag` behind a Windows-safe CLI guard enforcing strict `vX.Y.Z` SemVer, manifest agreement, dated `## [X.Y.Z] - YYYY-MM-DD` heading, and `[X.Y.Z]: https://...` compare link.
- `scripts/check-dependency-audit.mjs` (+ `.d.mts`) - zero-dependency fail-closed npm audit JSON validator supporting `--run`, `--prod-report`/`--full-report`, `--strict-moderate`, and `--summary`.
- `spec/public-api.spec.ts` - expanded canary to all 43 runtime exports (`15` Calculator baseline + `28` documented surface) and updated the stale `file:../` comment.
- `spec/release-and-package-scripts.spec.ts` - added isolated subprocess and unit negative controls closing `HBSP-C1` plus audit and workflow-governance negative controls.

### Commit 5 (`3ca81b0`) - Least-privilege SHA-pinned workflows and weekly dependency audit

**Files changed:**
- `.github/workflows/dependency-audit.yml` - new Mondays 06:00 UTC + `workflow_dispatch` + path-filtered `pull_request` read-only audit workflow uploading `reports/audit/` for 7 days and writing `$GITHUB_STEP_SUMMARY`.
- `.github/workflows/release.yml` - split into read-only `verify-and-pack` (`contents: read`) and tag-only `publish` (`contents: write`, passing `--repo "${{ github.repository }}"`), so dry-runs never hold write permission.
- `.github/workflows/ci.yml`, `.github/workflows/pages.yml` - pinned all Actions across all 4 workflows to live-verified 40-char Node 24 commit SHAs with `# vN` comments, `persist-credentials: false`, and explicit `timeout-minutes`; set `ci.yml` concurrency `cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}`, added `npm run audit:ci` on Node 24, and aligned step/job labels.
- `spec/release-and-package-scripts.spec.ts` - added live-repository governance check across all 4 workflows; subsequent follow-up commit `d377892` switched subprocess negative controls from blocking `spawnSync` to async `execFile` + `Promise.all` with explicit 30s timeouts to eliminate worker-timeout flakes under heavy I/O or Stryker runs.

---

## Technical Decisions

| Decision | Rationale | Alternatives rejected |
|---|---|---|
| Narrowed override `overrides["typed-rest-client"].qs: "^6.17.2"` (`H-1(a)`) | `typed-rest-client@2.3.1` still pins `"qs": "6.15.1"` upstream; scoping to `typed-rest-client` clears all `qs` advisories cleanly without affecting unrelated packages. | Deleting override (leaves 4 moderate `qs` advisories); cross-major `minimatch@11` override inside Stryker (rejected by owner under `H-1(a)`). |
| Explicit `"exclude": ["node_modules", "dist", "dist-sample"]` in `tsconfig.spec.json` | Previously `tsconfig.spec.json` inherited `"exclude": ["node_modules", "dist", "spec"]` from `tsconfig.json`, silently skipping every spec file during `npm run typecheck`. | Leaving `spec/` excluded (would have left `public-api.types.spec.ts` compile-time canaries unenforced). |
| Sibling `.d.mts` declarations for tested `.mjs` scripts | Enables strict TypeScript checking of `spec/release-and-package-scripts.spec.ts` without enabling `allowJs` or shipping anything in the npm tarball. | Disabling strict checks or weakening `tsconfig.spec.json`. |
| Pass `--repo "${{ github.repository }}"` in `release.yml` `publish` job | The split `publish` job downloads only the packed artifact without checking out Git, so `gh release create` requires explicit `--repo`. | Checking out the full repo again in `publish`. |

---

## Documentation Updates

- `docs/implementation-plans/2026-12-23_hbsp-36-xps-01-tranche-3-remediation.md` and `docs/implementation-plans/_index.md` - recorded owner approval (`H-1(a)`..`H-4(a)`).
- `docs/dependency-audit-policy.md` - authored dependency security policy, `DAP-001` 90-day exception, and `qs` override trigger.
- `docs/backlog.md` - reconciled `v21 -> v22` (`HBSP-35`, `LIFECYCLE-P7-B2`, `HBSP-36`, closing `HBSP-C1`, date-qualifying `HBSP-34` audit note, fixing stale prose).
- `CHANGELOG.md` - populated `## [Unreleased]` covering post-`v0.3.0` work while keeping `## [0.3.0] - 2026-08-17` immutable.
- `README.md` - documented `npm run audit:ci`, `npm run report:sample` (`dist-sample/`), and aligned `npm run mutate` lane-gating description.
- `docs/releasing.md` - documented split `verify-and-pack` / `publish` jobs, stricter `verify-release-tag.mjs` rules, and tarball exclusions.
- `docs/README.md` - linked `docs/dependency-audit-policy.md` and `docs/releasing.md`.
- `docs/templates/implementation-log.template.md`, `docs/implementation-logs/2026-12-23_hbsp-36-xps-01-tranche-3-remediation.md`, `docs/walkthroughs/2026-12-23_hbsp-36-xps-01-tranche-3-remediation.md` - added log template, immutable session log, and batch walkthrough.

---

## Lessons Learned

- Always verify `tsc -p <config> --listFiles` when extending a base `tsconfig.json` that excludes `spec/`: TypeScript inherits `exclude` over child `include`, which silently exempted `spec/public-api.types.spec.ts` from `npm run typecheck` until explicitly overridden.
- Regenerating `package-lock.json` via `npm install --package-lock-only` followed by `npm audit fix --package-lock-only` avoids stale-`node_modules` `ERESOLVE` loops when upgrading `vitest` / `@vitest/coverage-v8` peer pairs before running a clean `npm ci`.
- On Windows, normalising `\r\n` to `\n` inside `verify-release-tag.mjs` prevents false-negative multiline `$` regex failures on `CHANGELOG.md`.

---

## Recommendations / Next Steps

- [ ] Owner (`Gary Brooks`) reviews the green PR for `HBSP-36` and exercises sole merge authority. - owner / HIGH
- [ ] After merge, verify exact-head `main` CI (Node 20/22/24 + mutation), `Pages` (live HTTP 200 sample), `Release` dry-run (`workflow_dispatch`, read-only `verify-and-pack`, `publish` skipped), and `Dependency audit` dispatch, then append final delivery evidence to `HBSP-36` `Outcome` and `_index.md` and author paired handover `v9` in `test-automation-portfolio` (`XPS-01` D2). - post-merge / MEDIUM
- [ ] Re-evaluate `DAP-001` (`minimatch@10.2.6` under Stryker) before `2027-03-23` or immediately when `@stryker-mutator/core` adopts `minimatch >= 11.0.8`. - maintenance / LOW
- [ ] Decide separately whether to cut `v0.3.1` after Tranche 3 closes (`H-2(a)` keeps `v0.3.0` frozen). - owner / LOW

---

*Session logged: 2026-12-23. Author: Antigravity (on behalf of Gary Brooks, approved under HBSP-36 v1).*
