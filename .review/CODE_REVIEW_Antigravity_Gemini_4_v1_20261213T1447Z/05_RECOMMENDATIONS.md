# Recommendations

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1447Z.md) | [Next: Architecture Assessment ->](06_ARCHITECTURE_ASSESSMENT.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T14:47Z

Per the project's [Development Workflow](../../README.md) (lines 18-65), `hand-baked-screenplay-pattern` is resting and any substantive code, dependency, or policy change requires a saved, indexed, owner-approved implementation plan before edits begin. The recommendations below are ordered to guide triage and planning.

## Recommended Refactors

- **R-01 (High -- Security & Toolchain): Clear fixable dev-toolchain advisories and add CI audit visibility.** Under an approved maintenance plan, bump `vitest` / `@vitest/coverage-v8` (`^4.1.12` or evaluated `5.x`) and `@stryker-mutator/*` (`^10.1.1`), refresh or remove the stale `"qs": "^6.16.0"` override in [package.json](../../package.json) (line 71), and run `npm audit fix` to clear the 13 fixable advisories (including critical `cross-spawn` and high `vite`). Explicitly decide and record how to treat the unfixable moderate `minimatch` advisory under Stryker, and add a scheduled or PR-level `npm audit` workflow step alongside `npm audit --omit=dev`.
- **R-02 (Medium -- Correctness): Harden `deepEqual`, `Actor.answer`, and `includes`.** Fix [src/util.ts](../../src/util.ts) (lines 36-62) so `Date`, `RegExp`, `Map`, and `Set` never falsely equal `{}` or mismatched instances and circular objects do not overflow the stack; await `answerable` before `isQuestionLike` in [src/screenplay/Actor.ts](../../src/screenplay/Actor.ts) (lines 94-101) so async nested questions unwrap; and guard `Array.isArray(actual)` in [src/expectations/expectations.ts](../../src/expectations/expectations.ts) (lines 42-45) so nullish values produce `AssertionError` rather than `TypeError`.
- **R-03 (Medium -- Packaging & Exports): Export `RunStatus`, exclude `dist/sample/**` from `.tgz`, and split `release.yml` permissions.** Re-export `RunStatus` from [src/reporting/index.ts](../../src/reporting/index.ts) (line 2); compile `src/sample/sampleReport.ts` via a separate non-packaged tsconfig so `dist/sample/**` (7 files) never enters the `.tgz`, and enforce that exclusion in [scripts/test-packed-package.mjs](../../scripts/test-packed-package.mjs); split [.github/workflows/release.yml](../../.github/workflows/release.yml) into read-only verify/pack and tag-only `contents: write` publish jobs; strengthen [scripts/verify-release-tag.mjs](../../scripts/verify-release-tag.mjs) to check date and compare-link headers; and pin GitHub Actions to commit SHAs.
- **R-04 (Low-Medium -- Reporting & Sample Consistency): Align `ReportModel`, `Actor` falsy throws, and `sampleReport.ts`.** Propagate interrupted open activities to a failed scene outcome in [src/reporting/ReportModel.ts](../../src/reporting/ReportModel.ts) (lines 175-184), use `Outcome.fromError` in [src/screenplay/Actor.ts](../../src/screenplay/Actor.ts) (line 87) and [src/reporting/ReportModel.ts](../../src/reporting/ReportModel.ts) (line 171), and update [src/sample/sampleReport.ts](../../src/sample/sampleReport.ts) (lines 83, 108) to use `Cast.whereEachActorCan` and `Outcome.fromError`.
- **R-05 (Medium -- Selective Test Hardening): Close high-value assertion and canary gaps without chasing 100% mutation blindly.** Add targeted unit tests for `util.ts`, `Send.ts` (`Send.a`, `Send.the`, Question-backed description), `LastResponse.header`, `ManageData.using`, `Question.isAQuestion`, and `formatDuration >= 1000ms`; add the 8 missing default-stage functions to [spec/public-api.spec.ts](../../spec/public-api.spec.ts); add negative-control fixtures for memory isolation and extension preservation in [spec/provider-conformance.spec.ts](../../spec/provider-conformance.spec.ts); and deliver candidate `HBSP-C1` for `verify-release-tag.mjs` and `test-packed-package.mjs`.

## Next Steps

- **Step 1 (Immediate -- Triage & Backlog Reconciliation):** Present this review's findings to the project owner, resolve the four recorded questions below, and reconcile [docs/backlog.md](../../docs/backlog.md) (updating `Last Updated`, `Based on`, adding resolved `HBSP-35` and `LIFECYCLE-P7-B2`, fixing line 334 and lines 863-864, and replacing the stale "0 vulnerabilities" claim) alongside [CHANGELOG.md](../../CHANGELOG.md) `[Unreleased]`, [.github/workflows/ci.yml](../../.github/workflows/ci.yml) (lines 37, 64), and [README.md](../../README.md) (line 373).
- **Step 2 (Short-Term -- Dependency Security Maintenance):** Draft and get owner approval on a focused plan for R-01 (clearing the 13 fixable dev advisories, recording the disposition of Stryker's `minimatch`, and adding a CI audit check).
- **Step 3 (Short-Term -- `v0.3.1` Maintenance Slice if promoted):** Bundle R-02 (runtime defects), R-03 (`RunStatus` export + `dist/sample/**` pack exclusion + `release.yml` least-privilege split), R-04 (`ReportModel`/`Actor`/`sampleReport.ts`), and R-05 (targeted tests + canary + `HBSP-C1`) under one small, well-scoped plan, then cut `v0.3.1` only under separate owner release authority.
- **Step 4 (Routine Hygiene):** Fix the HTML toggle button `type="button"` / `aria-label` in [src/reporting/renderHtml.ts](../../src/reporting/renderHtml.ts) (line 106), correct the `Stage.theActorInTheSpotlight` JSDoc ([src/screenplay/Stage.ts](../../src/screenplay/Stage.ts) line 60), align `@types/node` with the `>=20` engine floor, and prune the 13 stale merged remote branches on `origin`.

## Future Project Ideas

- **Nested-Task conformance case (optional v0.4.0+):** Add a fifth reusable conformance case to [src/conformance/ProviderConformance.ts](../../src/conformance/ProviderConformance.ts) verifying nested `Task` -> child `Interaction` ordering, failure propagation, and `scene:starts` extension preservation across providers.
- **Case-insensitive header lookup helper (additive):** Consider an additive `LastResponse.headerCaseInsensitive(name)` or documenting a normalised header map option on `HttpClient` adapters while keeping `LastResponse.header(name)` strictly backwards-compatible with the HBSP-29 baseline.
- **Optional `Ensure` description improvement (additive):** Include `actual.toString()` when `actual` is a `QuestionLike` (for example `#actor ensures that the status of the last response does equal 200`), gated behind a minor release after verifying no downstream snapshot assertions break.
- **Published mutation trend visibility (optional):** Once a second baseline is captured after selective remediation, record the score history table in [docs/mutation-testing.md](../../docs/mutation-testing.md) before deciding whether to set a conservative non-null `thresholds.break`.

## Recorded Questions for Owner Decision

1. **Dev-toolchain advisories and CI audit policy (Risk 1):** Should we promote a maintenance item to clear the 13 fixable dev advisories (and update/remove the `qs: ^6.16.0` override), accept or override Stryker's unfixable moderate `minimatch` advisory, and add a scheduled or PR-level `npm audit` check in CI?
2. **Immediate backlog and changelog reconciliation (Risk 3):** Should [docs/backlog.md](../../docs/backlog.md) and [CHANGELOG.md](../../CHANGELOG.md) `[Unreleased]` be updated now while resting, or bundled into the next promoted work cycle?
3. **`v0.3.1` packaging and correctness slice (Risks 2, 5, 6):** Should the `deepEqual` / `Actor.answer` / `includes` fixes, `RunStatus` barrel export, `dist/sample/**` tarball exclusion, and `sampleReport.ts` fixes be promoted as a `v0.3.1` maintenance slice?
4. **Selective mutation remediation and `HBSP-C1` (Risk 4):** Should selective assertion hardening (`util.ts`, `Send.ts`, `LastResponse.header`, `ManageData.using`, canary completeness) and `HBSP-C1` (negative-control tests for `verify-release-tag.mjs` and `test-packed-package.mjs`) be promoted?

---

[<- Previous: Cross-Project Analysis](04_CROSS_PROJECT_ANALYSIS.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1447Z.md) | [Next: Architecture Assessment ->](06_ARCHITECTURE_ASSESSMENT.md)
