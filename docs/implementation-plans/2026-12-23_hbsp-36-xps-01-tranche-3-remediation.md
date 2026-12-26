---
version: 1
created: 2026-12-23T10:49Z
updated: 2026-12-26T15:30Z
project: hand-baked-screenplay-pattern
type: implementation-plan
item: HBSP-36
status: implemented
approved: 2026-12-23
approved-by: Gary Brooks
merge-authority: owner
delivered: 2026-12-26
language: en-GB
---

# Implementation plan: HBSP-36 - XPS-01 Tranche 3 remediation, dev-toolchain security, core correctness, packaging and CI hardening

Read the [Development Workflow](../../README.md#development-workflow), [Calculator compatibility baseline](../compatibility.md), [ADR 0001](../adr/0001-provider-selection-boundary.md), [provider conformance kit guide](../05-provider-conformance-kit.md), [canonical backlog](../backlog.md), and [plan index](_index.md). This local child implementation plan operates under the owner-approved portfolio umbrella programme `XPS-01 v1` (Tranche 3; Decisions D1, D2 and D6 apply) and scopes one consolidated maintenance pass on `main` at `9d54466`.

**Goal.** Reopen resting repository `hand-baked-screenplay-pattern` for one bounded, consolidated Tranche 3 maintenance pull request (`HBSP-36`, incorporating and closing backlog candidate `HBSP-C1`) that resolves every verified actionable finding from the merged [Antigravity Gemini 4 v1 code review](../../.review/CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1447Z/00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1447Z.md) (`Risks 1-7`), clears all 12 fixable live dev-toolchain `npm audit` advisories (including 2 Critical and 3 High) while addressing Stryker's residual moderate `minimatch` dependency under explicit owner policy, delivers the portfolio-standard weekly scheduled dependency-audit workflow (`XPS-01` D6), hardens release and packaging verdict scripts with mandatory failing negative controls (`HBSP-C1`), fixes verified runtime, export, reporting and tarball-packaging defects, pins all GitHub Actions to immutable Node 24 commit SHAs with least-privilege `release.yml` jobs, and reconciles `docs/backlog.md`, `CHANGELOG.md` and companion documentation while preserving 100% backwards compatibility with the immutable `v0.3.0` distribution consumed by `calculator-screenplay-bdd`.

## Scope, exclusions and acceptance criteria

### In scope

  - **Workstream A (Theme 1 and `XPS-01` D6 - Dev-toolchain security remediation and weekly audit):**
    - Refresh direct devDependencies and [package-lock.json](../../package-lock.json) (isolated commit) to clear all 12 fixable live `npm audit` entries (`cross-spawn`, `vite`, `brace-expansion`, `source-map-js`, `zod`, `vitest`, `@vitest/coverage-v8`, `@vitest/mocker`, `fast-uri`, `qs`, `typed-rest-client`, `semver`): bump `vitest` and `@vitest/coverage-v8` from `^4.1.10` to `^4.1.12`, bump `@stryker-mutator/core` and `@stryker-mutator/vitest-runner` from `^10.0.0` to `^10.2.0`, refresh or retire the stale `"qs": "^6.16.0"` override in [package.json](../../package.json) (resolving `qs >= 6.17.2`), and resolve Stryker's unfixable moderate `minimatch` advisory (`GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`) per owner Decision `H-1`.
    - Add zero-dependency fail-closed audit validator `scripts/check-dependency-audit.mjs` plus `npm run audit:ci` in [package.json](../../package.json).
    - Author `docs/dependency-audit-policy.md` defining the zero-production-vulnerability gate, HIGH/CRITICAL dev-toolchain blocking threshold, weekly schedule, exception schema, and dated removal triggers.
    - Add `.github/workflows/dependency-audit.yml` (Mondays 06:00 UTC, `workflow_dispatch`, path-filtered `pull_request`, read-only `contents: read`, `concurrency`, `timeout-minutes: 10`, SHA-pinned Actions, fail-closed JSON validation and 7-day artefact upload).
  - **Workstream B (Theme 3 - Core runtime correctness, public API exports and reporting/sample alignment):**
    - [src/util.ts](../../src/util.ts) (`Risk 2` MEDIUM): harden `deepEqual` to compare `Date` symmetrically (using `Object.is(a.getTime(), b.getTime())` so `new Date(0)` never equals `{}` and two `Invalid Date` instances compare equal), compare `RegExp` (`source` and `flags`), `Map` and `Set` by structural contents, reject mismatched built-in prototypes against plain objects, and guard circular object graphs with a `WeakMap` visited-pair tracker.
    - [src/screenplay/Actor.ts](../../src/screenplay/Actor.ts) (`Risk 2` MEDIUM and `Risk 6` LOW-MEDIUM): await `answerable` before `isQuestionLike` in `Actor.answer` so `Promise<QuestionLike<T>>` and async nested questions unwrap cleanly without breaking the HBSP-29 `Answerable<T>` type baseline; normalise non-`Error` throws in `Actor.attemptsTo` via `Outcome.fromError(error)` so activity and scene error messages match for falsy throws such as `throw ''`.
    - [src/expectations/expectations.ts](../../src/expectations/expectations.ts) (`Risk 2` MEDIUM): guard `includes` with `Array.isArray(actual)` so `undefined`, `null` and other non-string/non-array runtime values return `false` and raise `AssertionError` (`kind: 'assertion'`) instead of an unhandled `TypeError` (`kind: 'error'`).
    - [src/reporting/index.ts](../../src/reporting/index.ts) (`Risk 5` MEDIUM): add `RunStatus` to package-root type re-exports, matching [CHANGELOG.md](../../CHANGELOG.md) (line 58) and [docs/backlog.md](../../docs/backlog.md) (line 823).
    - [src/reporting/ReportModel.ts](../../src/reporting/ReportModel.ts) (`Risk 6` LOW-MEDIUM): return a boolean from `interruptOpenActivities` and promote a scene with `scene:finishes(Outcome.successful())` to a failure outcome whenever still-open activities had to be interrupted; switch explicit error-event wrapping on lines 65, 82 and 171 to `Outcome.fromError(...)`.
    - [src/sample/sampleReport.ts](../../src/sample/sampleReport.ts) (`Risk 6` LOW-MEDIUM): switch line 108 to `Cast.whereEachActorCan(() => [ManageData.usingAnEmptyStore()])` and line 83 to `Outcome.fromError(error)` so the published Pages sample follows CGX-02 and CGX-03 guidance while keeping deterministic byte-stability.
    - [src/reporting/renderHtml.ts](../../src/reporting/renderHtml.ts) and [src/screenplay/Stage.ts](../../src/screenplay/Stage.ts) (`Risk 7` LOW): add `type="button"` and `aria-label="Toggle scene details"` on the scene toggle button, guard `Number.isFinite(ms)` in `formatTimestamp`, singularise `1 scene` when `total === 1`, and correct the `Stage.theActorInTheSpotlight` JSDoc to "Returns the actor most recently called upon on this stage."
  - **Workstream C (Theme 3 and Theme 2 - Tarball hygiene, complete 43-export API canary and `HBSP-C1` negative controls):**
    - Exclude non-public sample fixtures (`dist/**/sample/**`, 7 files) and source/declaration maps (`dist/**/*.map`, 135 files) from the packed `.tgz`: exclude `src/sample` from [tsconfig.json](../../tsconfig.json) (inherited by [tsconfig.cjs.json](../../tsconfig.cjs.json)), add dedicated `tsconfig.sample.json` emitting to gitignored `dist-sample/`, update [scripts/generate-sample-report.mjs](../../scripts/generate-sample-report.mjs) and [scripts/clean-dist.mjs](../../scripts/clean-dist.mjs) plus `build:sample` / `report:sample` in [package.json](../../package.json), keep [tsconfig.spec.json](../../tsconfig.spec.json) covering both `src` and `spec`, and add `!dist/**/*.map` and `!dist/**/sample/**` defence-in-depth exclusions in [package.json](../../package.json) `"files"`.
    - Harden [scripts/test-packed-package.mjs](../../scripts/test-packed-package.mjs): extract a testable packed-artefact validator rejecting any `dist/**/sample/**` or `*.map` path, any file outside the intended manifest/doc/`dist/**` allowlist, any missing required ESM/CJS entrypoint, and any runtime `dependencies`; pass `{ type: 'module' }` into `installPackedArtifact` before `npm install` instead of overwriting `esmFixture/package.json` afterwards; include `type RunStatus` in both ESM (`types.mts`) and CJS (`types.cts`) clean-room type smokes.
    - Harden [scripts/verify-release-tag.mjs](../../scripts/verify-release-tag.mjs): expose a testable verification function with a Windows-safe CLI entrypoint guard, enforcing strict `vX.Y.Z` SemVer format, agreement with `package.json` `version`, dated release heading `## [X.Y.Z] - YYYY-MM-DD`, and `[X.Y.Z]: https://...` compare/release link in [CHANGELOG.md](../../CHANGELOG.md) (matching [docs/releasing.md](../releasing.md)).
    - Expand [spec/public-api.spec.ts](../../spec/public-api.spec.ts) to pin all 43 package-root runtime exports (adding the 8 unguarded default-stage functions: `actorCalled`, `actorInTheSpotlight`, `assign`, `engage`, `resetDefaultStage`, `sceneStarts`, `sceneFinishes`, `testRunFinishes`) and update its stale `file:../` comment; add `RunStatus` compile-time checks to [spec/public-api.types.spec.ts](../../spec/public-api.types.spec.ts).
    - Add focused unit specs (`spec/util.spec.ts`, additions in `spec/expectations.spec.ts`, `spec/tasks-and-questions.spec.ts`, `spec/report-model.spec.ts`, `spec/render-html.spec.ts`) and new `HBSP-C1` / Theme 2 suite `spec/release-and-package-scripts.spec.ts` proving fail-closed non-zero exit codes for `verify-release-tag.mjs`, `test-packed-package.mjs`, `check-dependency-audit.mjs`, and workflow SHA/permission governance.
  - **Workstream D (Theme 5 - Least-privilege `release.yml` and SHA-pinned Node 24 Actions across all workflows):**
    - Split [.github/workflows/release.yml](../../.github/workflows/release.yml) into a read-only `verify-and-pack` job (`permissions: contents: read`, uploading `release/` artefact) and a tag-only `publish` job (`needs: verify-and-pack`, `if: startsWith(github.ref, 'refs/tags/v') && github.event_name == 'push' && inputs.dry_run != true`, `permissions: contents: write`), so `workflow_dispatch` dry-runs never hold `contents: write`.
    - Pin all GitHub Actions across [.github/workflows/ci.yml](../../.github/workflows/ci.yml), [.github/workflows/pages.yml](../../.github/workflows/pages.yml), [.github/workflows/release.yml](../../.github/workflows/release.yml), and `.github/workflows/dependency-audit.yml` to live-verified 40-character Node 24 commit SHAs with `# vN` comments, `persist-credentials: false`, and explicit `timeout-minutes` on every job.
    - In [.github/workflows/ci.yml](../../.github/workflows/ci.yml): set `concurrency.cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}`, run `npm run audit:ci` on the Node 24 verify leg, and align misleading step/job labels (`Verify (typecheck + build + test + package smokes)` and `mutation lane (score informational; job fails on tool error)`).
  - **Workstream E (Theme 4 and Section D - Backlog, CHANGELOG and companion documentation reconciliation):**
    - Reconcile [docs/backlog.md](../backlog.md) (`v21 -> v22`): update `Last Updated` and `Based on`; record delivered `HBSP-35` (PR #58) and `LIFECYCLE-P7-B2` (PRs #59-#60); record and close `HBSP-36` (closing candidate `HBSP-C1`); update the Risk Summary resolved count; date-qualify HBSP-34's historical `2026-09-03` `npm audit` statement and reference live audit status plus `docs/dependency-audit-policy.md`; annotate HBSP-34 AC line 334 to match the non-`continue-on-error` lane rule; remove the stale lines 863-864 MEDIUM-sequence sentence; include `test:package` in line 121's `verify` summary.
    - Populate `## [Unreleased]` in [CHANGELOG.md](../../CHANGELOG.md) covering post-`v0.3.0` work (`HBSP-34`, `.gitattributes`, `HBSP-35`, `LIFECYCLE-P7-B2`, and `HBSP-36`) while preserving `## [0.3.0] - 2026-08-17` intact.
    - Update [README.md](../../README.md) (aligning `npm run mutate` line 373 with the lane-gates / score-informational rule and Node >= 22 note, and documenting `npm run audit:ci`), [docs/releasing.md](../releasing.md) (documenting split release jobs, stricter changelog checks, and tarball exclusions), and [docs/README.md](../README.md) (linking `docs/dependency-audit-policy.md`).

### Exclusions (out of scope)

  - **Cutting a new semantic version tag or GitHub release (`v0.3.1`):** Per `README.md` Development Workflow and `docs/releasing.md`, cutting a release requires separate owner authority. Under recommended Decision `H-2(a)`, `package.json` remains at `"0.3.0"`, the immutable `v0.3.0` Git tag and GitHub release remain untouched, and downstream consumer `calculator-screenplay-bdd` requires zero changes.
  - **Broad Stryker mutation-survivor remediation (235 survivors):** Remains explicitly unpromoted under Potential Next Steps in [docs/backlog.md](../backlog.md) and `thresholds.break` stays `null` (Decision `H-3(a)`).
  - **Breaking major dev-toolchain migrations (`vitest` 5.x, `typescript` 7.x, `@types/node` 26.x):** All 12 fixable audit advisories clear within existing majors (`vitest` `^4.1.12`, `@stryker-mutator/*` `^10.2.0`); unforced major toolchain jumps remain out of scope.
  - **Breaking public API changes or new runtime dependencies:** The core library must retain zero `dependencies` and full backwards compatibility with the HBSP-29 Calculator baseline and ADR 0001.
  - **Changes in sibling or support repositories inside this PR:** Consumer `calculator-screenplay-bdd` is untouched here. Post-merge paired handover `v9` in `test-automation-portfolio` (`XPS-01` D2), `portfolio-prompts/registry.yml` sync, and any remote-branch pruning on `origin` (12 merged historical branches) are separate follow-up steps after owner merge and exact-main CI verification.
  - **Autonomous merging:** The owner (`Gary Brooks`) retains sole authority to merge any pull request.

### Acceptance criteria

  - `npm ci` succeeds cleanly on Node 20, 22 and 24 in CI (and locally on Node 24); `npm ls --all` exits `0`.
  - `npm audit --package-lock-only --omit=dev` exits `0` (`0` runtime vulnerabilities); `npm audit --package-lock-only --audit-level=high` exits `0` (`0` Critical, `0` High); under `H-1(a)` only the documented dev-only Stryker `minimatch` moderate exception remains, or `0` total advisories under `H-1(b)`.
  - `npm run audit:ci`, `npm run typecheck`, `npm run build`, `npm test`, `npm run test:package`, `npm run report:sample`, and full `npm run verify` all exit `0`.
  - Packed tarball (`npm pack --dry-run --ignore-scripts --json`) contains zero `dist/**/sample/**` files, zero `*.map` files, zero runtime `dependencies`, and passes both clean-room ESM and CommonJS runtime and strict TypeScript smokes (including `type RunStatus`).
  - `spec/public-api.spec.ts` guards all 43 runtime exports (`15` Calculator baseline + `28` documented surface) and `spec/public-api.types.spec.ts` compiles cleanly with zero HBSP-29 regressions.
  - Every mandatory failing negative control listed in Verification fails as expected when injected (and every new regression test fails before the fix and passes after it).
  - Hosted PR CI (`.github/workflows/ci.yml` across Node `[20, 22, 24]` + mutation lane on Node 24, and `.github/workflows/dependency-audit.yml` `pull_request` trigger) passes on the PR head; after owner merge, exact-main `CI`, `Pages` (live HTTP 200 sample check), and `Release` dry-run (`workflow_dispatch`, read-only `verify-and-pack`, `publish` skipped) all pass.
  - Zero live contradictions remain across `docs/backlog.md`, `CHANGELOG.md`, `README.md`, `docs/releasing.md`, `docs/dependency-audit-policy.md`, `docs/implementation-plans/_index.md`, and `.github/workflows/*.yml`.

## Evidence gathered before planning

All evidence below was gathered strictly read-only on `2026-12-23` against `hand-baked-screenplay-pattern` `main` at `9d54466807d1d36c2cc1c8aa4e3ed00237d2deca` (`9d54466`, Windows host, Node `v24.18.0`, npm `11.16.0`, clean working tree, `0` open PRs). No code, lockfile, workflow, or Git state was mutated.

| Surface / check | Live observed state on `2026-12-23` (`main@9d54466`) | Consequence for `HBSP-36` |
|---|---|---|
| Git state & diff since review (`f4aef1f..9d54466`) | Clean `main@9d54466`; `0` open PRs; tags `v0.1.0`, `v0.2.0`, `v0.3.0`; only PR #62 (9 files under `.review/CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1447Z/`) landed since `f4aef1f`. | Every source, spec, script, workflow and packaging finding from the `2026-12-13` review reproduces unchanged on `9d54466`. |
| Hosted CI / Pages / Release status (`gh run list`) | `CI` (`49341989056`, `2026-12-14`) and `Pages` (`49341989257`, `2026-12-14`) passed on `9d54466`; `Release` dry-run (`42398269263`, `2026-11-07`) passed on `9c811af`; handover `v8` (`2026-12-23T08:17Z`) is current through `9d54466`. | Baseline is green; post-merge verification must re-confirm exact-head `CI`, `Pages` and read-only `Release` dry-run. |
| Consumer `calculator-screenplay-bdd` pin | `calculator-screenplay-bdd/package.json` pins immutable `https://github.com/NeoCognitus70/hand-baked-screenplay-pattern/releases/download/v0.3.0/hand-baked-screenplay-pattern-0.3.0.tgz`. | Keep `v0.3.0` immutable and untouched (`H-2(a)`); preserve all 15 runtime and 5 type exports in [docs/compatibility.md](../compatibility.md) strictly additively. |
| `npm audit --package-lock-only --omit=dev` | Exit `0`: `found 0 vulnerabilities` (no `dependencies` field in `package.json`). | Published runtime surface remains zero-dependency and clean; weekly audit enforces 0-tolerance on `--omit=dev`. |
| `npm audit --package-lock-only` | Exit `1`: **15 dev-toolchain vulnerabilities (2 critical, 3 high, 10 moderate)** -- drifted up from 14 (1 critical, 4 high, 9 moderate) on `2026-12-13` because `vite@8.1.3` (`8.0.0 - 8.1.6`) escalated to **Critical** (`GHSA-p4f5-76q4-ffq7`) and `semver@7.8.4` (`7.0.0 - 7.8.5`) added a new **Moderate** ReDoS (`GHSA-rfgr-cjwv-66j6`). Full list: Critical `cross-spawn@7.0.6`, `vite@8.1.3`; High `brace-expansion@5.0.9`, `source-map-js@1.2.1`, `zod@4.5.4`; Moderate `vitest@4.1.10`, `@vitest/coverage-v8@4.1.10`, `@vitest/mocker@4.1.10`, `fast-uri@3.1.7`, `qs@6.16.0`, `typed-rest-client`, `semver@7.8.4`, and unfixable `minimatch@10.2.6` (`@stryker-mutator/core`, `@stryker-mutator/vitest-runner`). | 12 of 15 entries are directly fixable within current majors; stale `"qs": "^6.16.0"` override must be updated (`>=6.17.2`) or retired. Only the 3-entry Stryker `minimatch` chain lacks an upstream patch (`H-1`). |
| Live registry check (`npm view`, `npm outdated`) | `vitest@4.1.12` (`engines.node: "^20.0.0 \|\| ^22.0.0 \|\| >=24.0.0"`), `@vitest/coverage-v8@4.1.12`, `vite@8.4.5`, `qs@6.17.2`, `@stryker-mutator/core@10.2.0` (`engines.node: ">=22.0.0"`, still pins `"minimatch": "~10.2.4"`), `@stryker-mutator/vitest-runner@10.2.0` (`peerDependencies.vitest: ">=2.0.0"`), `minimatch@11.0.22` (`engines.node: "20 \|\| >=22"`, cross-major from `10.x`). | Upgrading Vitest `^4.1.12` and Stryker `^10.2.0` preserves Node 20 runtime compatibility and clears all 12 fixable entries. Cross-major `minimatch@11` is gated by owner Decision `H-1`. |
| Verified runtime & export defects (`src/`) | [src/util.ts](../../src/util.ts) (`L36-62`) falls through to `Object.keys()` for `Date` vs `{}`, `RegExp`, `Map`, `Set` and has no cycle guard; [src/screenplay/Actor.ts](../../src/screenplay/Actor.ts) (`L87`, `L94-101`) leaves `Promise<QuestionLike<T>>` unresolved and wraps `''` as `new Error('')`; [src/expectations/expectations.ts](../../src/expectations/expectations.ts) (`L42-45`) throws `TypeError` on `undefined`/`null`; [src/reporting/index.ts](../../src/reporting/index.ts) (`L2`) omits `RunStatus`; [src/reporting/ReportModel.ts](../../src/reporting/ReportModel.ts) (`L175-184`) leaves scene `passed` with interrupted activity; [src/sample/sampleReport.ts](../../src/sample/sampleReport.ts) (`L83`, `L108`) uses `Outcome.from` in `catch` and shared `ManageData`; [src/reporting/renderHtml.ts](../../src/reporting/renderHtml.ts) (`L26`, `L106`, `L211`) and [src/screenplay/Stage.ts](../../src/screenplay/Stage.ts) (`L60`) show low-impact polish gaps. | All fixes are small, dependency-free, strictly additive/bug-fixing, and directly testable. |
| Packaging, scripts & canary (`package.json`, `scripts/`, `spec/`) | Packed `.tgz` ships 320 files (395.7 KB unpacked) including 7 `dist/**/sample/**` files and 135 `.map` files; `scripts/test-packed-package.mjs` (`L117-120`, `L147-152`) whitelists all `dist/` and overwrites `esmFixture/package.json`; `scripts/verify-release-tag.mjs` (`L16`) omits date and compare-link checks; neither script has negative tests (`HBSP-C1`); `spec/public-api.spec.ts` checks 35 of 43 exports. | Separate `tsconfig.sample.json`, `!dist/**/*.map` / `!dist/**/sample/**` exclusions, hardened verdict scripts, full 43-export canary, and `HBSP-C1` subprocess/unit negative controls close Risks 4 and 5 cleanly. |
| Workflows & verified Action SHAs (`gh api`, `2026-12-23`) | All three workflows pin mutable major tags (`@v5`/`@v7`); `release.yml` (`L22-23`) holds `contents: write` on dry-run; `ci.yml` lacks `audit:ci` and `timeout-minutes` and mislabels `verify`/`mutation`; no `dependency-audit.yml` exists. Verified SHAs on `2026-12-23`: `actions/checkout@v7` (`3d3c42e5aac5ba805825da76410c181273ba90b1`), `actions/setup-node@v7` (`8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce`), `actions/upload-artifact@v7` (`cf430e030ddbb5b0abf93d22962f4752f3646cd9`), `actions/download-artifact@v7` (`37930b1c2abaa49bbe596cd826c3c89aef350131`), `actions/upload-pages-artifact@v5` (`184611a949513b20f61dfa428290541c8711cfdf`), `actions/deploy-pages@v5` (`368f82528645a54fb793d4d04e342629a3f51346`). | Pin all 4 workflows to these exact Node 24 commit SHAs with `persist-credentials: false`, split `release.yml` into read-only `verify-and-pack` + tag-only `publish`, and add weekly `dependency-audit.yml`. |
| Documentation & backlog contradictions | [docs/backlog.md](../backlog.md) (`v21`) still claims `npm audit` = `0` vulnerabilities, omits delivered `HBSP-35` and `LIFECYCLE-P7-B2`, carries `Last Updated: 2026-08-17` and `Based on: 3560e76`, checks `[x]` on removed `continue-on-error` (line 334), retains stale MEDIUM-sequence prose (lines 863-864), and omits `test:package` (line 121); [CHANGELOG.md](../../CHANGELOG.md) `[Unreleased]` is blank. | Reconciled in Workstream E (`docs/backlog.md` v22, `CHANGELOG.md`, `README.md`, `docs/releasing.md`, `docs/dependency-audit-policy.md`, `docs/README.md`). |

## Proposed design

### Workstream A: Dev-toolchain security remediation and weekly audit (`Theme 1`, `XPS-01` D6)

  - **Manifest and lockfile ([package.json](../../package.json), [package-lock.json](../../package-lock.json)):**
    - Bump `"vitest": "^4.1.12"`, `"@vitest/coverage-v8": "^4.1.12"`, `"@stryker-mutator/core": "^10.2.0"`, and `"@stryker-mutator/vitest-runner": "^10.2.0"`. Keep `"typescript": "^5.7.0"` (resolves `5.9.3`, clean) and `"@types/node": "^22.10.0"` (or `"^20.19.0"` if owner selects `H-4(b)`).
    - Inspect `npm explain qs` after refreshing `@stryker-mutator/core@10.2.0`: if `typed-rest-client` resolves `qs >= 6.17.2` natively without an override, delete `"overrides"`; otherwise narrow it to `"overrides": { "typed-rest-client": { "qs": "^6.17.2" } }` and record the removal trigger in `docs/dependency-audit-policy.md`.
    - Handle Stryker's transitive `minimatch` (`~10.2.4`, vulnerable `7.0.0 - 11.0.7`) strictly per owner Decision `H-1`:
      - Under `H-1(a)` (recommended): add no cross-major override; record a dated 90-day dev-only policy exception in `docs/dependency-audit-policy.md` and `docs/backlog.md` with removal trigger (`@stryker-mutator/core` adopts `minimatch >= 11.0.8`), achieving `0` production, `0` Critical and `0` High vulnerabilities.
      - Under `H-1(b)`: test parent-scoped `overrides["@stryker-mutator/core"].minimatch: "^11.0.22"` against a full `npm run mutate` run; keep only if Stryker completes with `0` errors and `0` total audit advisories, otherwise fall back to `H-1(a)`.
    - Add `"audit:ci": "node scripts/check-dependency-audit.mjs --run"` (or lock-only invocation capturing prod + full JSON) in [package.json](../../package.json).
  - **Fail-closed audit validator (`scripts/check-dependency-audit.mjs`):**
    - Zero-dependency ESM Node script with exported pure validator `evaluateAuditReports({ prodReport, fullReport, allowModerate })` plus CLI entrypoint guard.
    - Reads `--prod-report <path>` and `--full-report <path>` (or executes `npm audit --package-lock-only --omit=dev --json` and `npm audit --package-lock-only --json` in `--run` mode using `process.execPath` + `process.env.npm_execpath` without `shell: true`).
    - Fails closed (exit `1`) if either report is missing, empty, malformed JSON, or lacks numeric `metadata.vulnerabilities` fields (`info`, `low`, `moderate`, `high`, `critical`), or if `prod` total `> 0`, or if `full` `high + critical > 0` (and `full` `moderate > 0` when `--strict-moderate` is passed under `H-1(b)`).
    - Writes a concise Markdown table to `--summary <path>` for `$GITHUB_STEP_SUMMARY`.
  - **Weekly audit workflow (`.github/workflows/dependency-audit.yml`) and policy (`docs/dependency-audit-policy.md`):**
    - Triggers: `schedule` (`cron: '0 6 * * 1'`, Mondays 06:00 UTC), `workflow_dispatch`, and `pull_request` on paths `.github/workflows/dependency-audit.yml`, `package.json`, `package-lock.json`, `docs/dependency-audit-policy.md`, `scripts/check-dependency-audit.mjs`.
    - `permissions: { contents: read }`, `concurrency: { group: dependency-audit-${{ github.ref }}, cancel-in-progress: false }`, `timeout-minutes: 10`, Node 24, SHA-pinned Actions with `persist-credentials: false`.
    - Captures `reports/audit/npm-audit-prod.json` and `reports/audit/npm-audit-full.json`, validates them via `scripts/check-dependency-audit.mjs`, appends `reports/audit/summary.md` to `$GITHUB_STEP_SUMMARY`, and uploads `reports/audit/` (`if: always()`, `if-no-files-found: error`, `retention-days: 7`).

### Workstream B: Core correctness, `RunStatus` export and reporting/sample alignment (`Theme 3`)

  - **`deepEqual` hardening ([src/util.ts](../../src/util.ts)):**
    - Keep exported signature `deepEqual(a: unknown, b: unknown): boolean` unchanged; delegate to `deepEqualInternal(a, b, seen: WeakMap<object, Set<object>>)`.
    - Order of checks:
      1. `Object.is(a, b)` -> `true`.
      2. Non-object or `null` -> `false`.
      3. Cycle guard: if `seen.get(a)?.has(b)` -> `true`; otherwise record `(a, b)` in `seen` before descending.
      4. Symmetric built-in guards (`||`):
         - `Date`: both `Date` and `Object.is(a.getTime(), b.getTime())` (rejects `Date` vs `{}`; treats two `Invalid Date` instances as equal).
         - `RegExp`: both `RegExp` and `a.source === b.source && a.flags === b.flags`.
         - `Map`: both `Map`, equal `.size`, every entry `[k, v]` in `a` matches an unmatched entry in `b` (fast-path `b.has(k)` for primitive/reference keys plus one-to-one structural key matching for object keys).
         - `Set`: both `Set`, equal `.size`, one-to-one structural match across all elements.
         - `Array`: both `Array`, equal `.length`, element-wise `deepEqualInternal`.
      5. Prototype/tag compatibility for remaining objects: reject mismatched `Object.prototype.toString.call(a) !== Object.prototype.toString.call(b)` and mismatched non-plain prototypes (`isPlainObject(o)` accepts `Object.prototype` or `null`, otherwise requires `Object.getPrototypeOf(a) === Object.getPrototypeOf(b)`).
      6. Enumerable own-key length check + `Object.prototype.hasOwnProperty.call(b, key)` + recursive `deepEqualInternal`.
  - **`Actor.answer` and `Actor.attemptsTo` ([src/screenplay/Actor.ts](../../src/screenplay/Actor.ts)):**
    - In `Actor.answer<T>(answerable: Answerable<T>): Promise<T>`:
      ```ts
      const resolved = await answerable;
      if (isQuestionLike<Answerable<T>>(resolved)) {
        return this.answer(resolved.answeredBy(this));
      }
      return resolved as T;
      ```
      Unwraps synchronous `Question<QuestionLike<T>>`, `Promise<QuestionLike<T>>`, and async `Question<Promise<QuestionLike<T>>>` recursively without narrowing or breaking any HBSP-29 `Answerable<T>` type check.
    - In `Actor.attemptsTo` (`catch (error)`): derive `const outcome = Outcome.fromError(error);` and announce `error: outcome.status === 'failure' ? outcome.error : new Error(String(error))` so `throw ''` carries `'a falsy value was thrown (empty string)'` identically on `activity:fails` and `scene:finishes`, preventing duplicate/blank error blocks in `renderHtml`.
  - **`includes` nullish guard ([src/expectations/expectations.ts](../../src/expectations/expectations.ts)):**
    - Check `typeof actual === 'string'`, then `Array.isArray(actual)`, else return `false`. Preserves exact TypeScript signature `includes<T>(expected: T): Expectation<string | readonly T[]>` while ensuring `Ensure.that(undefined, includes('x'))` throws `AssertionError` (`kind: 'assertion'`).
  - **`RunStatus` export ([src/reporting/index.ts](../../src/reporting/index.ts)):**
    - Export `RunStatus` alongside `ActivityReport`, `RunReport`, and `SceneReport` (re-exported automatically from `src/index.ts`). Strictly additive type-only export.
  - **Reporting crash-truth and HTML/sample polish ([src/reporting/ReportModel.ts](../../src/reporting/ReportModel.ts), [src/reporting/renderHtml.ts](../../src/reporting/renderHtml.ts), [src/sample/sampleReport.ts](../../src/sample/sampleReport.ts), [src/screenplay/Stage.ts](../../src/screenplay/Stage.ts)):**
    - `interruptOpenActivities` returns `boolean` (`true` when at least one activity was still open). In `case 'scene:finishes'`, if `interrupted && Outcome.isSuccessful(event.outcome)`, set `currentScene.outcome` to `Outcome.fromError(new Error(...))` naming the scene so a passing scene can never hide an interrupted failed activity. Use `Outcome.fromError(...)` consistently at lines 65, 82 and 171.
    - In `renderHtml.ts`: add `type="button" aria-label="Toggle scene details"` on `<button class="toggle">`, return `'invalid timestamp'` if `!Number.isFinite(ms)` in `formatTimestamp`, and singularise `report.total === 1 ? 'scene' : 'scenes'`.
    - In `sampleReport.ts`: switch line 108 to `Cast.whereEachActorCan(() => [ManageData.usingAnEmptyStore()])` and line 83 to `Outcome.fromError(error)`.
    - In `Stage.ts`: update line 60 JSDoc to "Returns the actor most recently called upon on this stage."

### Workstream C: Tarball hygiene, 43-export API canary and `HBSP-C1` negative controls (`Theme 2` & `Risk 4/5`)

  - **Separate sample compilation from packaged `dist/`:**
    - Add `"src/sample"` to `"exclude"` in [tsconfig.json](../../tsconfig.json) (inherited by [tsconfig.cjs.json](../../tsconfig.cjs.json)).
    - Keep `"include": ["src", "spec"]` and `"exclude": ["node_modules", "dist", "dist-sample"]` in [tsconfig.spec.json](../../tsconfig.spec.json) so `npm run typecheck` still typechecks `src/sample/sampleReport.ts` and `spec/sample-report.spec.ts`.
    - Add `tsconfig.sample.json` extending `./tsconfig.json` with `"outDir": "./dist-sample"`, `"rootDir": "./src"`, `"declaration": false`, `"declarationMap": false`, `"sourceMap": false`, `"include": ["src/sample/**/*.ts"]`, `"exclude": ["node_modules", "dist", "dist-sample", "spec"]`.
    - Add `dist-sample/` to [.gitignore](../../.gitignore); extend [scripts/clean-dist.mjs](../../scripts/clean-dist.mjs) to clean `dist` (and `dist-sample` when present, guarded by `basename(...)` checks); update [scripts/generate-sample-report.mjs](../../scripts/generate-sample-report.mjs) to import `../dist-sample/sample/sampleReport.js`; update [package.json](../../package.json) with `"build:sample": "tsc -p tsconfig.sample.json"` and `"report:sample": "npm run build:sample && node scripts/generate-sample-report.mjs"`.
    - Add `"!dist/**/*.map"` and `"!dist/**/sample/**"` to [package.json](../../package.json) `"files"` so the published `.tgz` drops from 320 files to ~178 clean runtime/declaration files with zero `.map` and zero `sample/` files.
  - **Hardened verdict scripts and `HBSP-C1` negative controls:**
    - Extract `scripts/validate-packed-artifact.mjs` (exported `validatePackedArtifact({ packed, manifest, packageName })`) called by [scripts/test-packed-package.mjs](../../scripts/test-packed-package.mjs), rejecting empty `packed.files`, mismatched `packed.id`, non-empty `manifest.dependencies`, any path outside the top-level allowlist or `dist/**`, any `dist/**/sample/**` path, any `*.map` path, and any missing required entrypoint (`CHANGELOG.md`, `LICENSE`, `README.md`, `package.json`, `dist/index.d.ts`, `dist/index.js`, `dist/cjs/index.d.ts`, `dist/cjs/index.js`, `dist/cjs/package.json`).
    - Update `installPackedArtifact(fixtureDirectory, tarball, extraManifestFields = {})` in [scripts/test-packed-package.mjs](../../scripts/test-packed-package.mjs) so `{ type: 'module' }` is written before `npm install` rather than overwriting `esmFixture/package.json` afterwards, and add `type RunStatus` assertions to both `types.mts` and `types.cts`.
    - Export `verifyReleaseTag({ tag, manifest, changelog })` from [scripts/verify-release-tag.mjs](../../scripts/verify-release-tag.mjs) behind a Windows-safe CLI entrypoint check (`fileURLToPath(import.meta.url) === resolve(process.argv[1])`), enforcing strict `/^v\d+\.\d+\.\d+$/`, exact match against `v${manifest.version}`, dated changelog heading `/^## \[<version>\] - \d{4}-\d{2}-\d{2}$/m`, and `[<version>]: https://...` compare/release link.
    - Expand [spec/public-api.spec.ts](../../spec/public-api.spec.ts) to all 43 runtime exports (`15 + 28`) and [spec/public-api.types.spec.ts](../../spec/public-api.types.spec.ts) to assert `RunStatus`.
    - Add `spec/release-and-package-scripts.spec.ts` covering `HBSP-C1` subprocess and unit negative controls for `verify-release-tag.mjs`, `test-packed-package.mjs` / `validate-packed-artifact.mjs`, `check-dependency-audit.mjs`, and workflow SHA/permission/timeout checks.

### Workstream D and E: Least-privilege SHA-pinned CI and documentation reconciliation (`Theme 4`, `Theme 5`, Section D)

  - **Workflows:**
    - [.github/workflows/release.yml](../../.github/workflows/release.yml): split into `verify-and-pack` (`permissions: contents: read`, `timeout-minutes: 15`, runs `verify-release-tag.mjs` on tag push, `npm run verify`, `npm pack`, `sha256sum`, uploads `release/` artefact) and `publish` (`needs: verify-and-pack`, `if: startsWith(github.ref, 'refs/tags/v') && github.event_name == 'push' && inputs.dry_run != true`, `permissions: contents: write`, `timeout-minutes: 10`, downloads artefact and runs `gh release create`).
    - [.github/workflows/ci.yml](../../.github/workflows/ci.yml): pin all Actions to verified SHAs with `persist-credentials: false`, add `timeout-minutes` (`verify`: 15, `mutation`: 20), set `cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}`, run `npm run audit:ci` on `matrix.node == 24`, and update step/job labels (`Verify (typecheck + build + test + package smokes)`, `mutation lane (score informational; job fails on tool error)`).
    - [.github/workflows/pages.yml](../../.github/workflows/pages.yml): pin all Actions to verified SHAs with `persist-credentials: false`, add `timeout-minutes` (`build`: 15, `deploy`: 10).
    - `.github/workflows/dependency-audit.yml`: new weekly scheduled audit workflow per Workstream A.
  - **Documentation reconciliation:**
    - Reconcile [docs/backlog.md](../backlog.md) (`v21 -> v22`), [CHANGELOG.md](../../CHANGELOG.md) (`[Unreleased]`), [README.md](../../README.md), [docs/releasing.md](../releasing.md), [docs/README.md](../README.md), and add `docs/dependency-audit-policy.md`.

### Alternatives considered, trade-offs and risks

  - **Alternative 1 (Recommended): One consolidated Tranche 3 PR (`HBSP-36`) on branch `maint/hbsp-36-xps-01-tranche-3-remediation` with strict per-workstream commits.**
    - *Pros:* Matches `XPS-01` D1, avoids repeated lockfile, backlog and Pages churn, delivers `HBSP-C1` alongside the packaging and release script fixes it verifies, and preserves commit-level rollback.
    - *Cons:* Touches multiple surfaces in one PR (mitigated by strict scoped commits, zero breaking API changes, and full Node 20/22/24 + mutation + Pages CI verification).
  - **Alternative 2: Split into 3 separate PRs (dependencies/audit, core code/packaging, CI/docs).**
    - *Pros:* Smaller individual diffs.
    - *Cons:* Triples owner review/merge overhead and causes repeated `docs/backlog.md`, `CHANGELOG.md` and Pages redeploys.
  - **Alternative 3: Docs-only reconciliation now (defer code fixes, tarball cleanup and dependency upgrades).**
    - *Rejected:* Leaves 2 Critical and 3 High dev-toolchain advisories live in `package-lock.json`, leaves empirically reproduced `deepEqual` / `Actor.answer` / `includes` defects unfixed, and fails `XPS-01` acceptance criteria.
  - **Key risks and mitigations:**
    - *Risk 1 - Separating `src/sample` breaks `pages.yml` or `spec/sample-report.spec.ts`:* *Mitigation:* Keep `src/sample` inside `tsconfig.spec.json` and Vitest config; run `npm run verify && npm run report:sample` locally and verify generated `report/index.html` is non-empty, byte-identical on repeat runs, and has zero external URLs; verify exact-main `Pages` deployment post-merge.
    - *Risk 2 - `npm pack` glob exclusion `!dist/**/*.map` behaves differently across npm versions on Node 20/22/24:* *Mitigation:* Verify packed file list empirically in `scripts/test-packed-package.mjs` on all three CI matrix cells (`[20, 22, 24]`); if npm on Node 20 retains any `.map` file under `"files"`, disable `sourceMap`/`declarationMap` in `tsconfig.json` and re-verify before opening the PR.
    - *Risk 3 - `Actor.answer` async unwrapping alters TypeScript inference for HBSP-29 Calculator types:* *Mitigation:* Keep `Answerable<T>` signature backwards-compatible and run `npm run typecheck` over `spec/public-api.types.spec.ts` plus clean-room ESM and CommonJS `tsc --strict` smokes in `npm run test:package`.
    - *Risk 4 - `@stryker-mutator/*@10.2.0` + `vitest@4.1.12` compatibility on Node 24 mutation lane:* *Mitigation:* Isolate dependency upgrades in commit 2; confirm `peerDependencies` (`vitest >= 2.0.0`) via `npm ls --all` and observe the live CI `mutation` job on the PR head (where Stryker runs without `continue-on-error` and requires `reports/mutation/` artefact upload).
    - *Risk 5 - Node 20 and Node 22 runtimes are not installed on this Node 24 workstation:* *Mitigation:* Run full local verification on Node 24 (`v24.18.0`) and rely on hosted GitHub Actions CI matrix `[20, 22, 24]` on the PR head and exact-head `main` as required evidence before recording delivery.

## Steps

All implementation steps execute only after explicit owner approval of `HBSP-36 v1` (including decisions `H-1` through `H-4`).

1. **Branch and commit approved plan first (Commit 1):**
   - Verify `main` is clean at `9d54466` (or fetch/fast-forward if updated) and create branch `maint/hbsp-36-xps-01-tranche-3-remediation`.
   - Record the owner's verbatim decision, identity, UTC date, scope and merge authority in this plan (`status: approved`, `approved: "<UTC date>"`), update [docs/implementation-plans/_index.md](_index.md), and commit those two planning records alone before any dependency, code, script or workflow edit.
2. **Workstream A - Isolated dependency and lockfile refresh (Commit 2):**
   - Author `docs/dependency-audit-policy.md` reflecting owner Decision `H-1`.
   - Update [package.json](../../package.json) (`vitest` / `@vitest/coverage-v8` `^4.1.12`, `@stryker-mutator/core` / `@stryker-mutator/vitest-runner` `^10.2.0`, `qs` override updated to `>=6.17.2` or retired per `npm explain qs`, optional `H-1(b)` / `H-4(b)` choices if approved, and `audit:ci` / `build:sample` scripts) and regenerate [package-lock.json](../../package-lock.json) on Node 24.
   - Verify `npm ci`, `npm ls --all`, `npm audit --package-lock-only --omit=dev` (`0`), `npm audit --package-lock-only --audit-level=high` (`0`), and `npm run verify`.
3. **Workstream B - Core runtime correctness, `RunStatus` export and reporting/sample fixes (Commit 3):**
   - Add failing regression tests first in `spec/util.spec.ts`, [spec/expectations.spec.ts](../../spec/expectations.spec.ts), [spec/tasks-and-questions.spec.ts](../../spec/tasks-and-questions.spec.ts), [spec/report-model.spec.ts](../../spec/report-model.spec.ts), [spec/render-html.spec.ts](../../spec/render-html.spec.ts), and [spec/public-api.types.spec.ts](../../spec/public-api.types.spec.ts); record pre-fix failures.
   - Implement fixes in [src/util.ts](../../src/util.ts), [src/screenplay/Actor.ts](../../src/screenplay/Actor.ts), [src/expectations/expectations.ts](../../src/expectations/expectations.ts), [src/reporting/index.ts](../../src/reporting/index.ts), [src/reporting/ReportModel.ts](../../src/reporting/ReportModel.ts), [src/reporting/renderHtml.ts](../../src/reporting/renderHtml.ts), [src/sample/sampleReport.ts](../../src/sample/sampleReport.ts), and [src/screenplay/Stage.ts](../../src/screenplay/Stage.ts).
   - Confirm all regression and existing tests pass (`npm test`, `npm run typecheck`).
4. **Workstream C - Tarball exclusions, 43-export canary, hardened verdict scripts and `HBSP-C1` negative controls (Commit 4):**
   - Add `tsconfig.sample.json`, update [tsconfig.json](../../tsconfig.json), [tsconfig.spec.json](../../tsconfig.spec.json), [.gitignore](../../.gitignore), [package.json](../../package.json) `"files"`, [scripts/clean-dist.mjs](../../scripts/clean-dist.mjs), and [scripts/generate-sample-report.mjs](../../scripts/generate-sample-report.mjs).
   - Add `scripts/validate-packed-artifact.mjs` and `scripts/check-dependency-audit.mjs`; harden [scripts/test-packed-package.mjs](../../scripts/test-packed-package.mjs) and [scripts/verify-release-tag.mjs](../../scripts/verify-release-tag.mjs).
   - Expand [spec/public-api.spec.ts](../../spec/public-api.spec.ts) to all 43 runtime exports and add `spec/release-and-package-scripts.spec.ts` (`HBSP-C1` negative controls).
   - Run `npm run verify`, `npm run report:sample`, `npm run audit:ci`, and `npm pack --dry-run --ignore-scripts --json`.
5. **Workstream D - Least-privilege `release.yml`, weekly `dependency-audit.yml` and SHA-pinned Actions (Commit 5):**
   - Create `.github/workflows/dependency-audit.yml`; update [.github/workflows/ci.yml](../../.github/workflows/ci.yml), [.github/workflows/pages.yml](../../.github/workflows/pages.yml), and [.github/workflows/release.yml](../../.github/workflows/release.yml) with verified 40-character SHAs, `persist-credentials: false`, `timeout-minutes`, split `release.yml` permissions, and updated CI labels.
   - Verify workflow-governance tests in `spec/release-and-package-scripts.spec.ts` pass.
6. **Workstream E - Documentation reconciliation, records and draft PR (Commit 6):**
   - Reconcile [docs/backlog.md](../backlog.md) (`v21 -> v22`), [CHANGELOG.md](../../CHANGELOG.md), [README.md](../../README.md), [docs/releasing.md](../releasing.md), and [docs/README.md](../README.md).
   - Re-run full verification (`npm ci`, `npm run audit:ci`, `npm run verify`, `npm run report:sample`, `npm run coverage`), record an immutable implementation log under `docs/implementation-logs/` and walkthrough under `docs/walkthroughs/`, push branch, open one draft PR on `NeoCognitus70/hand-baked-screenplay-pattern`, confirm hosted PR CI (`CI` on Node 20/22/24 + `mutation` on Node 24 + `dependency-audit.yml` PR check) is 100% green, and stop for explicit owner merge authority.
7. **Stop points:** Pause and submit a linked `_v2.md` revision if:
   - `npm audit` discloses a new Critical/High advisory without a compatible fix;
   - `@stryker-mutator/*@10.2.0` fails under Node 24 or Vitest `4.1.12`;
   - Any HBSP-29 Calculator compatibility canary (`spec/public-api.spec.ts` or `spec/public-api.types.spec.ts`) fails unexpectedly.

## Verification

### Positive checks (all must exit `0`)

  - `npm ci` and `npm ls --all` on Node 24 locally (and Node 20, 22, 24 in CI).
  - `npm audit --package-lock-only --omit=dev` (`0` vulnerabilities); `npm audit --package-lock-only --audit-level=high` (`0` Critical, `0` High); `npm run audit:ci`.
  - `npm run verify`:
    - `npm run typecheck` (`tsc -p tsconfig.spec.json`, covering `src/` including `src/sample/` and all `spec/` files including `RunStatus` and HBSP-29 compatibility canaries);
    - `npm run build` (ESM `dist/` and CJS `dist/cjs/` with zero `sample/` files emitted);
    - `npm test` (all existing 128 tests + new unit, regression, 43-export canary and `HBSP-C1` negative-control tests);
    - `npm run test:package` (clean-room ESM and CommonJS runtime + strict `tsc` consumer smokes on the real packed `.tgz`, including `type RunStatus`, preserving `esmFixture/package.json` `dependencies`, asserting zero `sample/`, zero `*.map`, and zero runtime `dependencies`).
  - `npm pack --dry-run --ignore-scripts --json`: confirms `0` `dist/**/sample/**` entries, `0` `*.map` entries, and all 9 required entrypoints/metadata files present.
  - `npm run report:sample`: builds `dist-sample/`, writes self-contained `report/index.html`, byte-identical across repeated runs, zero external asset references.
  - `npm run coverage` (informational, recorded in log/walkthrough).
  - Hosted GitHub Actions on PR head: `CI` (Node 20, 22, 24 verify + Node 20 coverage + Node 24 Stryker `mutation` lane uploading `mutation-report`) and `Dependency audit` (`pull_request` trigger uploading `reports/audit/`).
  - Post-merge exact-head `main` verification (after owner merge): `CI`, `Pages` (live `https://neocognitus70.github.io/hand-baked-screenplay-pattern/` HTTP 200 with provenance banner and 3 scenes), `Release` manual dry-run (`gh workflow run release.yml --ref main -f dry_run=true` confirming `verify-and-pack` succeeds with `contents: read` and `publish` is skipped), and `Dependency audit` dispatch on `main`.

### Mandatory failing negative controls (every control must fail / reject as designed)

1. **`deepEqual` false-positive and cycle controls (`spec/util.spec.ts`):**
   - `deepEqual(new Date(0), {})`, `deepEqual(/foo/i, /foo/g)`, `deepEqual(/foo/, /bar/)`, `deepEqual(new Map([['a', 1]]), new Map([['b', 2]]))`, `deepEqual(new Set([1]), new Set([2]))`, and `Ensure.that(new Date(0), equals({} as unknown as Date))` MUST all evaluate `false` / reject with `AssertionError` (all five passed falsely on `main@9d54466`).
   - Unequal circular structures (`a.self = a` vs `b.self = b; b.extra = 1`) MUST return `false` without throwing `RangeError: Maximum call stack size exceeded`.
2. **Async nested `QuestionLike<T>` control (`spec/tasks-and-questions.spec.ts`):**
   - `await actor.answer(Question.about('outer', async () => Question.about('inner', () => 42)))` and `await actor.answer(Promise.resolve(structuralQuestionLike))` MUST resolve to `42` (failed on `main@9d54466`, which returned the unresolved question object); a rejected inner question MUST reject rather than swallow errors.
3. **`includes` nullish control (`spec/expectations.spec.ts`):**
   - `Ensure.that(undefined as unknown as string, includes('x'))` and `Ensure.that(null as unknown as string, includes('x'))` MUST reject with `AssertionError` (never `TypeError`).
4. **Reporting crash-truth and falsy-throw controls (`spec/report-model.spec.ts`, `spec/render-html.spec.ts`):**
   - `buildReport([scene:starts, activity:starts, scene:finishes(Outcome.successful()), test-run:finishes])` MUST return `status: 'failed'`, `succeeded: 0`, `failed: 1` (failed on `main@9d54466`, which reported `status: 'passed'`).
   - A scene whose activity executes `throw ''` MUST produce matching `'a falsy value was thrown (empty string)'` messages without rendering an empty `<div class="error-message"></div>`.
5. **`HBSP-C1` `verify-release-tag.mjs` subprocess negative controls (`spec/release-and-package-scripts.spec.ts`):**
   - Invoke `node scripts/verify-release-tag.mjs` in isolated `os.tmpdir()` fixtures with (a) missing tag, (b) mismatched tag `v0.3.1` vs manifest `0.3.0`, (c) malformed tag `0.3.0`, (d) missing or undated `## [0.3.0]` heading, and (e) missing `[0.3.0]: https://...` compare link -> EACH MUST exit non-zero with a clear diagnostic.
6. **`HBSP-C1` `test-packed-package.mjs` / `validate-packed-artifact.mjs` negative controls (`spec/release-and-package-scripts.spec.ts`):**
   - Feed synthetic packed metadata containing (a) unintended top-level file `secret.txt`, (b) leaked `dist/sample/sampleReport.js`, (c) leaked `dist/cjs/sample/sampleReport.js`, (d) leaked `dist/index.js.map`, (e) missing `dist/cjs/index.js`, (f) non-empty runtime `dependencies`, and (g) mismatched `packed.id` -> EACH MUST throw.
   - Invoke `node scripts/test-packed-package.mjs` as a subprocess against a tampered temp package declaring a runtime dependency or missing `dist/cjs/index.js` -> MUST exit non-zero.
7. **Audit validator and workflow-governance negative controls (`spec/release-and-package-scripts.spec.ts`):**
   - Feed missing report path, malformed JSON, synthetic production vulnerability (`low: 1`), and synthetic dev HIGH vulnerability (`high: 1`) to `check-dependency-audit.mjs` -> EACH MUST exit non-zero.
   - Feed workflow YAML with a floating `@v7` tag, missing `persist-credentials: false`, missing `timeout-minutes`, or `contents: write` on `verify-and-pack` -> EACH MUST fail.

## Delivery and rollback

  - **Repository:** `NeoCognitus70/hand-baked-screenplay-pattern` (one consolidated draft PR under `XPS-01` D1).
  - **Branch:** `maint/hbsp-36-xps-01-tranche-3-remediation` cut from `main@9d54466`.
  - **Ordered commit boundaries inside the PR:**
    1. Approved plan (`HBSP-36 v1`) and `docs/implementation-plans/_index.md` commit (before implementation).
    2. Isolated dependency/lockfile commit (`package.json`, `package-lock.json`, `docs/dependency-audit-policy.md`).
    3. Workstream B core correctness, `RunStatus` export, reporting/sample fixes and regression specs.
    4. Workstream C tarball separation (`tsconfig.sample.json`, `package.json` `"files"`, `generate-sample-report.mjs`), hardened `verify-release-tag.mjs` / `test-packed-package.mjs` / `check-dependency-audit.mjs`, 43-export canary, and `HBSP-C1` negative controls.
    5. Workstream D workflows (`.github/workflows/dependency-audit.yml`, split `release.yml`, SHA-pinned `ci.yml` and `pages.yml`).
    6. Workstream E documentation reconciliation (`docs/backlog.md` v22, `CHANGELOG.md`, `README.md`, `docs/releasing.md`, `docs/README.md`), implementation log and walkthrough.
  - **Publication scope:** No npm publish, no Git tag, and no GitHub release mutation under recommended `H-2(a)`. GitHub Pages republishes the deterministic sample automatically on merge to `main` via `.github/workflows/pages.yml`.
  - **Merge authority:** Owner (`Gary Brooks`) retains sole merge authority after reviewing green PR CI evidence.
  - **Post-merge follow-up (separate PRs after merge and exact-main verification):**
    - Append delivery evidence to `Outcome` in this plan and `docs/implementation-plans/_index.md` (and set `status: implemented`, `delivered: "<UTC date>"`).
    - Author paired handover `v9` (`session-notes/hand-baked-screenplay-pattern_session-notes_v9_*.{md,html}`) and rebuild `session-notes/manifest.json` in `test-automation-portfolio` (`XPS-01` D2).
    - Sync `portfolio-prompts/registry.yml` notes if needed (`HBSP-36` / `HBSP-C1` closed, weekly audit added, project returned to `resting`).
    - Optionally prune the 12 historical merged remote branches on `origin` if separately authorised.
  - **Rollback and recovery verification:**
    - *Full rollback:* Open a revert PR on `main` using `git revert -m 1 <merge-sha>`, run `npm ci && npm run verify && npm run report:sample`, confirm green CI across Node 20/22/24 + mutation lane and Pages redeploy.
    - *Partial rollback (toolchain regression):* Because Commit 2 isolates `package.json` devDependency updates and `package-lock.json`, revert Commit 2 alone to restore the prior lockfile while retaining all runtime bug fixes, `RunStatus` export, tarball hygiene, `HBSP-C1` negative controls, and least-privilege SHA-pinned workflows; verify recovery with `npm ci && npm run verify`.

## Decisions put to the owner

Already authorised under `XPS-01 v1` (2026-12-14, Gary Brooks) and carried forward without re-asking: **D1** (consolidated per-repo child plan and PR, owner merges), **D2** (post-merge paired handover refresh), and **D6** (weekly scheduled dependency-audit workflow).

Four bounded local choices are put to the owner alongside approval of `HBSP-36 v1`:

  - **H-1 (Stryker transitive `minimatch` moderate advisory `GHSA-g3hv-75wg-m249` / `GHSA-c859-jr93-m5j4`):** Even latest `@stryker-mutator/core@10.2.0` still depends on `"minimatch": "~10.2.4"`, while the fix is cross-major `minimatch >= 11.0.8` (latest `11.0.22`). Production dependencies are zero (`npm audit --omit=dev` = `0`). Choose `(a)` upgrade `vitest`/`@vitest/coverage-v8` to `^4.1.12` and `@stryker-mutator/*` to `^10.2.0`, clear all 12 fixable advisories (`0` production, `0` Critical, `0` High), update or retire the `qs` override (`qs >= 6.17.2`), and record a dated 90-day dev-only policy exception for Stryker's moderate `minimatch` advisory in `docs/dependency-audit-policy.md` and `docs/backlog.md` with an upstream removal trigger (recommended), or `(b)` additionally probe a parent-scoped cross-major override `overrides["@stryker-mutator/core"].minimatch: "^11.0.22"` against a full `npm run mutate` run to reach `0` moderate advisories as well, falling back to `(a)` if Stryker fails.
  - **H-2 (Immutable `v0.3.0` release freeze and consumer `calculator-screenplay-bdd` compatibility):** `calculator-screenplay-bdd` pins immutable GitHub release tarball `v0.3.0`, and `README.md` requires separate owner authority to cut a tag or release. Choose `(a)` keep `package.json` at `"0.3.0"` and leave the `v0.3.0` tag and GitHub release frozen/untouched during `HBSP-36`, documenting all changes under `CHANGELOG.md` `## [Unreleased]` and deferring any `v0.3.1` cut to a separate release step after Tranche 3 closes (recommended), or `(b)` bump to `0.3.1` and authorise cutting tag/release `v0.3.1` after merge (leaving `calculator-screenplay-bdd` on `v0.3.0` until separately promoted).
  - **H-3 (Stryker mutation-survivor remediation scope vs Risk 4 uncovered helpers):** [docs/backlog.md](../backlog.md) keeps the 235 HBSP-34 surviving mutants unpromoted and `thresholds.break: null`. Choose `(a)` keep broad 235-survivor remediation unpromoted and add only focused unit/regression/canary/`HBSP-C1` tests directly tied to `HBSP-36`'s fixes (recommended), or `(b)` also add tests in `HBSP-36` for the remaining Risk 4 zero-coverage public helpers (`Send.the` / `Send.ts` line 34 guard, `LastResponse.header`, `ManageData.using`, `Question.isAQuestion`, `AbilityToken.toString`, `formatDuration >= 1000ms`) and extra negative-control fixtures in `spec/provider-conformance.spec.ts` (still keeping `thresholds.break: null`).
  - **H-4 (`@types/node` floor alignment against `"engines": { "node": ">=20" }`):** `package.json` pins `"@types/node": "^22.10.0"` while CI tests Node `[20, 22, 24]`. Choose `(a)` retain `"@types/node": "^22.10.0"` (refreshed within `^22`) with Node 20 CI verify as the runtime compatibility backstop (recommended), or `(b)` downgrade `"@types/node"` to `"^20.19.0"` to enforce the Node 20 API ceiling at compile time locally as well.

| Decision | Options | Recommended | Owner's answer |
|---|---|---|---|
| **H-1 - Stryker `minimatch` moderate advisory** | `(a)` Clear all 12 fixable advisories (`0` prod / `0` Critical / `0` High) + dated 90-day dev-only policy exception for Stryker `minimatch`; `(b)` Also probe cross-major scoped `minimatch@^11.0.22` override under Stryker | **(a)** Policy exception (no unsupported cross-major override) | **(a)** Approved by Gary Brooks on 2026-12-23 |
| **H-2 - `v0.3.0` release tag freeze** | `(a)` Keep `v0.3.0` frozen, record `HBSP-36` under `CHANGELOG.md` `[Unreleased]`, defer any `v0.3.1` cut; `(b)` Cut `v0.3.1` release after merge | **(a)** Keep `v0.3.0` frozen; no tag cut now | **(a)** Approved by Gary Brooks on 2026-12-23 |
| **H-3 - Stryker survivor remediation scope** | `(a)` Keep 235-survivor programme unpromoted, add focused tests for `HBSP-36` fixes + canary + `HBSP-C1`; `(b)` Also cover Risk 4 uncovered helpers and extra conformance drift fixtures | **(a)** Focused tests only; keep survivor remediation unpromoted | **(a)** Approved by Gary Brooks on 2026-12-23 |
| **H-4 - `@types/node` floor** | `(a)` Keep `"@types/node": "^22.10.0"` with Node 20 CI backstop; `(b)` Downgrade to `"^20.19.0"` | **(a)** Keep `^22.10.0` | **(a)** Approved by Gary Brooks on 2026-12-23 |

## Owner authorisation

Approved by the project owner (**Gary Brooks**) on `2026-12-23` for **`HBSP-36 v1`** with all recommended options selected (`H-1(a)`, `H-2(a)`, `H-3(a)`, `H-4(a)`). This approval record and the updated plan index are committed first on branch `maint/hbsp-36-xps-01-tranche-3-remediation` before any dependency, code, script or workflow edits. The owner retains sole merge authority on every pull request.

## Outcome

Implemented, merged on owner authority in [PR #63](https://github.com/NeoCognitus70/hand-baked-screenplay-pattern/pull/63) at `main@32cf241` (`2026-12-26`), and verified green on exact-head `main` (`CI` run [`51967257255`](https://github.com/NeoCognitus70/hand-baked-screenplay-pattern/actions/runs/51967257255) PASS, `Pages` run [`51967257181`](https://github.com/NeoCognitus70/hand-baked-screenplay-pattern/actions/runs/51967257181) PASS; live sample report HTTP `200`, `7,009` B at <https://neocognitus70.github.io/hand-baked-screenplay-pattern/>). Immutable `v0.3.0` release remains frozen (`H-2(a)`); `0` open items remain.
